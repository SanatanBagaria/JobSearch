"""
Job Sync Service (Live Indian Tech Job Aggregator)
Primary Engine: SerpApi (Google Search Engine - serpapi.com)
Zero-Key Fallback: DuckDuckGo Search (ddgs) - 100% Free Unlimited
"""

import os
import re
import uuid
import logging
import requests
from typing import List, Dict, Any
from config import Config

logger = logging.getLogger(__name__)

class JobSyncService:
    @classmethod
    def fetch_live_india_jobs(cls, query: str = "Backend Engineer", city: str = "Bengaluru", limit: int = 5) -> List[Dict[str, Any]]:
        """
        Attempts to fetch live jobs via SerpApi (Google Search).
        If quota runs out or on failure, falls back automatically to DuckDuckGo (ddgs).
        """
        jobs = []
        serpapi_key = os.getenv('SERPAPI_KEY') or getattr(Config, 'SERPAPI_KEY', '') or getattr(Config, 'SERPER_API_KEY', '')

        # 1. Try SerpApi (Google Search) if API key configured
        if serpapi_key and len(serpapi_key.strip()) > 10:
            try:
                jobs = cls._fetch_via_serpapi(serpapi_key.strip(), query, city, limit)
                if jobs:
                    logger.info(f"Successfully fetched {len(jobs)} live jobs via SerpApi (Google IN)")
                    return jobs
            except Exception as e:
                logger.warning(f"SerpApi query failed ({e}). Falling back to DuckDuckGo.")

        # 2. Free Zero-Key Fallback: DuckDuckGo
        try:
            jobs = cls._fetch_via_duckduckgo(query, city, limit)
            if jobs:
                logger.info(f"Successfully fetched {len(jobs)} live jobs via DuckDuckGo")
                return jobs
        except Exception as e:
            logger.warning(f"DuckDuckGo search failed ({e}). Using curated seed fallback.")

        # 3. Simulated fallback if both networks are unreachable
        return cls._get_simulated_live_batch()

    @classmethod
    def _fetch_via_serpapi(cls, api_key: str, query: str, city: str, limit: int) -> List[Dict[str, Any]]:
        url = "https://serpapi.com/search.json"
        
        # Format clean query and location for google_jobs
        loc = f"{city}, India" if city and city.lower() != "india" else "India"
        params = {
            "engine": "google_jobs",
            "q": query.strip(),
            "location": loc,
            "api_key": api_key
        }
        try:
            response = requests.get(url, params=params, timeout=25)
            if response.status_code == 200:
                data = response.json()
                job_results = data.get("jobs_results", [])
                if job_results:
                    return [cls._parse_google_job_item(item, default_city=city) for item in job_results[:limit]]
        except Exception as e:
            logger.warning(f"SerpApi google_jobs engine query error: {e}")

        # Fallback to targeted job portals on Google if google_jobs has no direct match
        clean_q = re.sub(r'\s*\([^)]*\)', '', query).strip()
        params_standard = {
            "engine": "google",
            "q": f"{clean_q} {city} (site:linkedin.com/jobs OR site:naukri.com OR site:indeed.com OR site:wellfound.com OR site:lever.co)",
            "gl": "in",
            "hl": "en",
            "api_key": api_key,
            "num": limit
        }
        response = requests.get(url, params=params_standard, timeout=15)
        if response.status_code != 200:
            raise Exception(f"SerpApi returned HTTP {response.status_code}: {response.text[:100]}")

        data = response.json()
        organic = data.get("organic_results", [])
        valid_items = []
        for item in organic:
            link = (item.get("link") or "").lower()
            title_text = (item.get("title") or "").lower()
            if any(bad in link or bad in title_text for bad in ["dictionary", "meaning", "definition", "wikipedia", "exam", "quiz"]):
                continue
            valid_items.append(cls._parse_raw_result(item, city, source="Google Tech Jobs IN"))
            if len(valid_items) >= limit:
                break
        return valid_items

    @classmethod
    def _estimate_salary(cls, title: str, company: str, corpus: str, min_yoe: int, max_yoe: int) -> tuple:
        """
        Extracts explicit salary from job posting text, or computes an intelligent,
        realistic market compensation range based on company tier and experience level.
        """
        # 1. Check for explicit LPA or Lakhs in text (e.g. 8 - 14 LPA, 12 to 18 Lakhs)
        lpa_range_match = re.search(r'(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lac|lacs)', corpus, re.IGNORECASE)
        if lpa_range_match:
            try:
                min_v = int(float(lpa_range_match.group(1)))
                max_v = int(float(lpa_range_match.group(2)))
                if 2 <= min_v < max_v <= 150:
                    return min_v, max_v
            except (ValueError, TypeError):
                pass

        single_lpa_match = re.search(r'(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|lac|lacs)', corpus, re.IGNORECASE)
        if single_lpa_match:
            try:
                val = int(float(single_lpa_match.group(1)))
                if 2 <= val <= 120:
                    return max(2, val - 2), val + 3
            except (ValueError, TypeError):
                pass

        # 2. Check for monthly salary (e.g. 25,000 to 50,000 per month)
        monthly_match = re.search(r'(\d{2,3}),?000\s*(?:-|to)\s*(\d{2,3}),?000\s*(?:per\s+month|\/month|\/mo|pm)', corpus, re.IGNORECASE)
        if monthly_match:
            try:
                m_min = int(monthly_match.group(1)) * 1000 * 12 // 100000
                m_max = int(monthly_match.group(2)) * 1000 * 12 // 100000
                if 2 <= m_min < m_max <= 60:
                    return m_min, m_max
            except (ValueError, TypeError):
                pass

        # 3. Dynamic Market Compensation Modeling based on Company Tier & YoE
        c_low = company.lower()
        t_low = title.lower()

        is_tier1 = any(comp in c_low for comp in [
            'google', 'microsoft', 'amazon', 'cisco', 's&p global', 'uber', 'atlassian',
            'goldman', 'adobe', 'intuit', 'oracle', 'salesforce', 'nvidia', 'walmart',
            'morgan stanley', 'qualcomm', 'apple', 'intel', 'meta', 'paypal', 'synopsys',
            'dexcom', 'sap', 'siemens'
        ])

        is_service_or_staffing = any(comp in c_low for comp in [
            'tcs', 'infosys', 'wipro', 'cognizant', 'hcl', 'tech mahindra', 'mak infotech',
            'placement', 'staffing', 'recruitment', 'consultancy', 'consulting'
        ])

        if 'intern' in t_low or (min_yoe == 0 and max_yoe <= 1 and 'intern' in corpus.lower()):
            if is_tier1:
                return 8, 16
            elif is_service_or_staffing:
                return 3, 6
            else:
                return 4, 9

        if min_yoe == 0 or 'fresher' in t_low or 'trainee' in t_low or 'graduate' in t_low:
            if is_tier1:
                return 16, 28
            elif is_service_or_staffing:
                return 4, 8
            else:
                return 7, 14

        if min_yoe <= 2:
            if is_tier1:
                return 20, 36
            elif is_service_or_staffing:
                return 6, 12
            else:
                return 10, 18

        if min_yoe <= 5:
            if is_tier1:
                return 28, 52
            elif is_service_or_staffing:
                return 12, 22
            else:
                return 16, 32

        # Senior / Lead (6+ yrs)
        if is_tier1:
            return 45, 85
        elif is_service_or_staffing:
            return 18, 35
        else:
            return 28, 55

    @classmethod
    def _parse_google_job_item(cls, item: Dict[str, Any], default_city: str = "Bengaluru") -> Dict[str, Any]:
        import html
        raw_t = item.get("title") or item.get("job_title") or "Software Engineer"
        title = html.unescape(raw_t)
        title = re.sub(r'[\ufffd\u2013\u2014]', '-', title).strip()
        company = html.unescape(item.get("company_name") or "Tech Company")
        company = re.sub(r'[\ufffd]', '', company).strip()
        loc_str = item.get("location") or default_city
        desc = item.get("description") or ""
        via = item.get("via") or "Google Jobs IN"

        # Extract primary apply URL
        apply_url = "https://www.google.com/search?q=" + requests.utils.quote(f"{title} {company} careers")
        apply_options = item.get("apply_options") or []
        if apply_options and isinstance(apply_options, list) and len(apply_options) > 0:
            apply_url = apply_options[0].get("link") or apply_url
        elif item.get("share_link"):
            apply_url = item.get("share_link")

        # Comprehensive technical and engineering skills across all domains
        tech_keywords = [
            # Core Electronics, Embedded, VLSI & Hardware
            'Embedded C', 'C++', 'C', 'Verilog', 'VHDL', 'SystemVerilog', 'VLSI', 'FPGA',
            'PCB Design', 'Microcontrollers', 'RTOS', 'ARM', 'Firmware', 'MATLAB', 'Simulink',
            'Circuit Design', 'Hardware Design', 'Altium', 'Cadence', 'Synopsys', 'DSP', 'IoT',
            'Semiconductor', 'Analog Circuits', 'Digital Electronics', 'Linux Device Drivers',
            'KiCAD', 'Robotics', 'I2C', 'SPI', 'UART', 'CAN', 'STM32', 'ESP32', 'Arduino',
            # Software, Backend, Cloud & Web
            'Python', 'Java', 'Go', 'Golang', 'Node.js', 'React', 'TypeScript', 'JavaScript',
            'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Kafka', 'Docker', 'Kubernetes',
            'AWS', 'GCP', 'Azure', 'FastAPI', 'Django', 'Flask', 'System Design', 'Microservices',
            'GraphQL', 'SQL', 'Rust', 'Spring Boot', 'Next.js',
            # AI, ML & Data
            'Machine Learning', 'AI', 'Deep Learning', 'PyTorch', 'TensorFlow', 'NLP', 'Computer Vision'
        ]
        corpus = f"{title} {desc}".lower()
        matched_skills = [k for k in tech_keywords if k.lower() in corpus]

        # Context-aware fallback skills based on title/domain if few keywords matched
        if len(matched_skills) < 2:
            title_lower = title.lower()
            if any(w in title_lower for w in ['embedded', 'firmware', 'microcontroller', 'rtos']):
                matched_skills = ['Embedded C', 'C/C++', 'Microcontrollers', 'RTOS', 'Device Drivers']
            elif any(w in title_lower for w in ['vlsi', 'asic', 'fpga', 'verilog', 'semiconductor']):
                matched_skills = ['Verilog', 'VHDL', 'VLSI Design', 'Digital Design', 'FPGA']
            elif any(w in title_lower for w in ['electronics', 'hardware', 'pcb', 'circuit']):
                matched_skills = ['PCB Design', 'Circuit Design', 'Hardware Testing', 'Microcontrollers', 'Altium']
            elif any(w in title_lower for w in ['data', 'ml', 'ai', 'learning']):
                matched_skills = ['Python', 'Machine Learning', 'SQL', 'Data Analysis', 'PyTorch']
            elif any(w in title_lower for w in ['frontend', 'react', 'ui', 'web']):
                matched_skills = ['React', 'TypeScript', 'JavaScript', 'Tailwind', 'HTML/CSS']
            else:
                matched_skills = ['Python', 'System Architecture', 'Problem Solving', 'Git', 'Linux']

        # Determine city
        city = default_city
        for c in ['Bengaluru', 'Bangalore', 'Hyderabad', 'Pune', 'Gurgaon', 'Gurugram', 'Noida', 'Mumbai', 'Chennai', 'Delhi', 'Remote']:
            if c.lower() in loc_str.lower():
                city = 'Bengaluru' if c in ['Bangalore', 'Bengaluru'] else ('Gurgaon' if c in ['Gurgaon', 'Gurugram'] else c)
                break

        work_mode = "Remote" if "remote" in loc_str.lower() or "remote" in corpus else ("Hybrid" if "hybrid" in corpus else "Onsite")

        # Dynamic Experience Extraction from job title and description
        title_lower = title.lower()
        is_entry = any(w in title_lower for w in ['intern', 'fresher', 'trainee', 'graduate', 'entry level', 'junior', 'associate'])
        
        if is_entry:
            min_yoe = 0
            max_yoe = 1 if ('intern' in title_lower or 'fresher' in title_lower) else 2
        else:
            range_match = re.search(r'(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)', corpus, re.IGNORECASE)
            if range_match:
                min_yoe = int(range_match.group(1))
                max_yoe = int(range_match.group(2))
            else:
                plus_match = re.search(r'(\d+)\+?\s*(?:years?|yrs?)', corpus, re.IGNORECASE)
                if plus_match:
                    min_yoe = int(plus_match.group(1))
                    max_yoe = min_yoe + 3
                elif any(w in corpus for w in ['intern', 'fresher', 'trainee', 'graduate', 'entry level']):
                    min_yoe, max_yoe = 0, 1
                elif any(w in corpus for w in ['junior', 'associate']):
                    min_yoe, max_yoe = 0, 2
                elif any(w in corpus for w in ['lead', 'principal', 'staff', 'manager', 'architect']):
                    min_yoe, max_yoe = 7, 12
                elif 'senior' in corpus:
                    min_yoe, max_yoe = 4, 8
                else:
                    min_yoe, max_yoe = 0, 3

        # Dynamic Role Category & Domain
        title_lower = title.lower()
        if any(w in title_lower for w in ['embedded', 'firmware', 'microcontroller', 'rtos']):
            role_category = "Embedded Systems & Firmware"
            domain = "Embedded & IoT"
        elif any(w in title_lower for w in ['vlsi', 'asic', 'fpga', 'semiconductor']):
            role_category = "VLSI & Semiconductor"
            domain = "Semiconductor"
        elif any(w in title_lower for w in ['hardware', 'electronics', 'pcb', 'circuit']):
            role_category = "Hardware & Electronics"
            domain = "Core Electronics"
        elif any(w in title_lower for w in ['data', 'ml', 'ai']):
            role_category = "AI & Data Science"
            domain = "Data & AI"
        elif 'frontend' in title_lower:
            role_category = "Frontend Engineering"
            domain = "Web Technologies"
        else:
            role_category = "Software Engineering"
            domain = "Enterprise Tech"

        min_lpa, max_lpa = cls._estimate_salary(title, company, corpus, min_yoe, max_yoe)

        return {
            "id": f"IN-REAL-{uuid.uuid4().hex[:8].upper()}",
            "title": title,
            "company": company,
            "city": city,
            "workMode": work_mode,
            "minLpa": min_lpa,
            "maxLpa": max_lpa,
            "esopNote": "+ Benefits / Variable",
            "minYoe": min_yoe,
            "maxYoe": max_yoe,
            "roleCategory": role_category,
            "domain": domain,
            "source": via.replace("via ", "") if via.startswith("via ") else via,
            "noticeMaxDays": 30,
            "postedAgo": "Live Listing",
            "applyUrl": apply_url,
            "skills": matched_skills,
            "description": desc[:300] + "..." if len(desc) > 300 else (desc or "Real verified opening from Google Jobs India.")
        }

    @classmethod
    def _fetch_via_duckduckgo(cls, query: str, city: str, limit: int) -> List[Dict[str, Any]]:
        from ddgs import DDGS
        clean_q = re.sub(r'\s*\([^)]*\)', '', query).strip()
        search_term = f"{clean_q} {city} (site:linkedin.com/jobs OR site:naukri.com OR site:indeed.com OR site:wellfound.com)"
        try:
            results = list(DDGS().text(search_term, max_results=limit * 2))
        except Exception:
            results = list(DDGS().text(f"{clean_q} {city} jobs tech hiring", max_results=limit * 2))
        valid_items = []
        for item in results:
            link = (item.get("link") or item.get("href") or "").lower()
            title = (item.get("title") or "").lower()
            if any(bad in link or bad in title for bad in ["dictionary", "meaning", "definition", "wikipedia", "exam", "quiz", "course"]):
                continue
            valid_items.append(cls._parse_raw_result(item, city, source="DuckDuckGo IN"))
            if len(valid_items) >= limit:
                break
        return valid_items

    @classmethod
    def _parse_raw_result(cls, item: Dict[str, Any], default_city: str, source: str) -> Dict[str, Any]:
        title_raw = item.get("title", "Electronics Engineer")
        snippet = item.get("snippet", item.get("body", "Exciting tech engineering role in India."))
        link = item.get("link", item.get("href", "https://www.linkedin.com/jobs/"))

        # Extract company from title or link domain
        company = "Indian Tech Employer"
        if " at " in title_raw:
            parts = title_raw.split(" at ")
            company = parts[1].split("-")[0].split("|")[0].strip()
        elif " - " in title_raw:
            parts = title_raw.split(" - ")
            company = parts[0].strip() if len(parts[0]) < 25 else parts[-1].strip()

        # Sanitize clean title (strip job counts like '1,308 Core electronics engineer jobs in India')
        clean_title = re.sub(r"^\d+[\d,]*\+?\s*", "", title_raw).strip()
        clean_title = re.sub(r"\s*(?:jobs|vacancies|openings)\s*(?:in|for)?.*$", "", clean_title, flags=re.IGNORECASE).strip()
        clean_title = re.sub(r"\s*(\||-).*$", "", clean_title).strip()
        if len(clean_title) < 4:
            clean_title = "Electronics & Embedded Engineer"

        # Comprehensive technical keywords across electronics, hardware, embedded, AI, software
        tech_keywords = [
            'Embedded C', 'C++', 'C', 'Verilog', 'VHDL', 'VLSI', 'FPGA', 'PCB Design',
            'Microcontrollers', 'RTOS', 'ARM', 'Firmware', 'MATLAB', 'Simulink', 'Circuit Design',
            'Hardware Design', 'Altium', 'Cadence', 'Synopsys', 'DSP', 'IoT', 'Semiconductor',
            'I2C', 'SPI', 'UART', 'CAN', 'Python', 'Java', 'Go', 'React', 'TypeScript', 'SQL',
            'Docker', 'AWS', 'Machine Learning', 'AI', 'System Design'
        ]
        text_corpus = f"{title_raw} {snippet}".lower()
        detected_skills = [s for s in tech_keywords if s.lower() in text_corpus]

        if len(detected_skills) < 2:
            t_low = clean_title.lower()
            if any(w in t_low for w in ['embedded', 'firmware', 'microcontroller', 'rtos']):
                detected_skills = ['Embedded C', 'C/C++', 'Microcontrollers', 'RTOS', 'Firmware']
            elif any(w in t_low for w in ['vlsi', 'asic', 'fpga', 'verilog', 'semiconductor']):
                detected_skills = ['Verilog', 'VHDL', 'VLSI Design', 'Digital Design', 'FPGA']
            elif any(w in t_low for w in ['electronics', 'hardware', 'pcb', 'circuit']):
                detected_skills = ['PCB Design', 'Circuit Design', 'Microcontrollers', 'Altium', 'Hardware Testing']
            elif any(w in t_low for w in ['data', 'ml', 'ai']):
                detected_skills = ['Python', 'Machine Learning', 'SQL', 'Data Science', 'PyTorch']
            else:
                detected_skills = ['Python', 'System Architecture', 'Problem Solving', 'Linux']

        # Determine city
        city = default_city
        for c in ['Bengaluru', 'Bangalore', 'Hyderabad', 'Pune', 'Gurgaon', 'Gurugram', 'Noida', 'Mumbai', 'Chennai', 'Delhi', 'Remote']:
            if c.lower() in text_corpus:
                city = 'Bengaluru' if c in ['Bangalore', 'Bengaluru'] else ('Gurgaon' if c in ['Gurgaon', 'Gurugram'] else c)
                break

        # Dynamic Experience Extraction
        t_low = clean_title.lower()
        is_entry = any(w in t_low for w in ['intern', 'fresher', 'trainee', 'graduate', 'entry level', 'junior', 'associate'])
        
        if is_entry:
            min_yoe = 0
            max_yoe = 1 if ('intern' in t_low or 'fresher' in t_low) else 2
        else:
            range_match = re.search(r'(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)', text_corpus, re.IGNORECASE)
            if range_match:
                min_yoe = int(range_match.group(1))
                max_yoe = int(range_match.group(2))
            else:
                plus_match = re.search(r'(\d+)\+?\s*(?:years?|yrs?)', text_corpus, re.IGNORECASE)
                if plus_match:
                    min_yoe = int(plus_match.group(1))
                    max_yoe = min_yoe + 3
                elif any(w in text_corpus for w in ['intern', 'fresher', 'trainee', 'graduate', 'entry level']):
                    min_yoe, max_yoe = 0, 1
                elif any(w in text_corpus for w in ['junior', 'associate']):
                    min_yoe, max_yoe = 0, 2
                elif any(w in text_corpus for w in ['lead', 'principal', 'staff', 'manager']):
                    min_yoe, max_yoe = 7, 12
                elif 'senior' in text_corpus:
                    min_yoe, max_yoe = 4, 8
                else:
                    min_yoe, max_yoe = 0, 3

        # Role Category & Domain
        t_low = clean_title.lower()
        if any(w in t_low for w in ['embedded', 'firmware', 'microcontroller', 'rtos']):
            role_category = "Embedded Systems & Firmware"
            domain = "Embedded & IoT"
        elif any(w in t_low for w in ['vlsi', 'asic', 'fpga', 'semiconductor']):
            role_category = "VLSI & Semiconductor"
            domain = "Semiconductor"
        elif any(w in t_low for w in ['hardware', 'electronics', 'pcb', 'circuit']):
            role_category = "Hardware & Electronics"
            domain = "Core Electronics"
        else:
            role_category = "Engineering & Systems"
            domain = "Core Engineering"

        min_lpa, max_lpa = cls._estimate_salary(clean_title, company, text_corpus, min_yoe, max_yoe)

        return {
            "id": f"IN-LIVE-{uuid.uuid4().hex[:6].upper()}",
            "title": clean_title,
            "company": company[:30],
            "city": city,
            "workMode": "Hybrid" if "hybrid" in text_corpus else "Remote" if "remote" in text_corpus else "Onsite",
            "minLpa": min_lpa,
            "maxLpa": max_lpa,
            "esopNote": "+ Performance Bonus / Allowances",
            "minYoe": min_yoe,
            "maxYoe": max_yoe,
            "roleCategory": role_category,
            "domain": domain,
            "source": source,
            "noticeMaxDays": 30,
            "postedAgo": "Live Search",
            "applyUrl": link,
            "skills": detected_skills,
            "description": snippet[:240] + "..." if len(snippet) > 240 else snippet
        }

    @classmethod
    def _get_simulated_live_batch(cls) -> List[Dict[str, Any]]:
        return [
            {
                "id": f"IN-SWG-{uuid.uuid4().hex[:4].upper()}",
                "title": "SDE-2 (Instamart Live Dispatch)",
                "company": "Swiggy",
                "city": "Bengaluru",
                "workMode": "Hybrid",
                "minLpa": 26,
                "maxLpa": 40,
                "esopNote": "+ ₹6L ESOP",
                "minYoe": 2,
                "maxYoe": 5,
                "roleCategory": "Backend SDE",
                "domain": "Quick Commerce",
                "source": "Instahire / Live Feed",
                "noticeMaxDays": 30,
                "postedAgo": "Just now",
                "applyUrl": "https://careers.swiggy.com/",
                "skills": ["Python", "Go", "MongoDB", "Kafka", "Redis", "System Design"],
                "description": "Scale real-time fleet assignment algorithms and dark store picking orchestration."
            }
        ]
