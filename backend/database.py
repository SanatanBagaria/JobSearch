import os
import json
import logging
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from config import Config

logger = logging.getLogger(__name__)

DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
os.makedirs(DATA_DIR, exist_ok=True)

class MockCollection:
    """Persistent file-backed collection fallback when MongoDB Atlas / local cluster is unreachable."""
    def __init__(self, name):
        self.name = name
        self.file_path = os.path.join(DATA_DIR, f"db_{name}.json")
        self._data = self._load()

    def _load(self):
        if os.path.exists(self.file_path):
            try:
                with open(self.file_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    if isinstance(data, list):
                        return data
            except Exception as e:
                logger.warning(f"Error loading persistent data from {self.file_path}: {e}")
        return []

    def _save(self):
        try:
            with open(self.file_path, 'w', encoding='utf-8') as f:
                json.dump(self._data, f, indent=2, ensure_ascii=False)
        except Exception as e:
            logger.warning(f"Error persisting data to {self.file_path}: {e}")

    def find(self, filter_query=None, projection=None):
        filter_query = filter_query or {}
        results = []
        for doc in self._data:
            match = True
            for k, v in filter_query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                res = doc.copy()
                if projection and projection.get('_id') == 0:
                    res.pop('_id', None)
                results.append(res)
        return results

    def find_one(self, filter_query=None, projection=None):
        results = self.find(filter_query, projection)
        return results[0] if results else None

    def insert_one(self, document):
        doc = document.copy()
        if '_id' not in doc:
            import uuid
            doc['_id'] = str(uuid.uuid4())
        self._data.append(doc)
        self._save()
        class InsertResult:
            def __init__(self, inserted_id):
                self.inserted_id = inserted_id
        return InsertResult(doc['_id'])

    def update_one(self, filter_query, update_doc, upsert=False):
        found = False
        set_fields = update_doc.get('$set', update_doc)
        for idx, doc in enumerate(self._data):
            match = True
            for k, v in filter_query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                self._data[idx].update(set_fields)
                found = True
                break
        if not found and upsert:
            new_doc = filter_query.copy()
            new_doc.update(set_fields)
            self.insert_one(new_doc)
            found = True
        if found:
            self._save()
        class UpdateResult:
            def __init__(self, matched_count):
                self.matched_count = 1 if found else 0
        return UpdateResult(1 if found else 0)

    def delete_one(self, filter_query):
        for idx, doc in enumerate(self._data):
            match = True
            for k, v in filter_query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                del self._data[idx]
                self._save()
                return True
        return False

    def delete_many(self, filter_query=None):
        filter_query = filter_query or {}
        before_count = len(self._data)
        if not filter_query:
            self._data = []
            deleted = before_count
        else:
            kept = []
            deleted = 0
            for doc in self._data:
                match = True
                for k, v in filter_query.items():
                    if isinstance(v, dict) and '$in' in v:
                        if doc.get(k) not in v['$in']:
                            match = False
                            break
                    elif doc.get(k) != v:
                        match = False
                        break
                if match:
                    deleted += 1
                else:
                    kept.append(doc)
            self._data = kept
        self._save()
        class DeleteResult:
            def __init__(self, count):
                self.deleted_count = count
        return DeleteResult(deleted)

    def count_documents(self, filter_query=None):
        return len(self.find(filter_query))


class MockDatabase:
    """Mock MongoDB Database instance with persistent local JSON storage."""
    def __init__(self, name):
        self.name = name
        self.collections = {}

    def __getitem__(self, item):
        if item not in self.collections:
            coll = MockCollection(item)
            self.collections[item] = coll
        return self.collections[item]

    def __getattr__(self, item):
        return self[item]

    def list_collection_names(self):
        return list(self.collections.keys())


class Database:
    """MongoDB Client Singleton with automatic fallback."""
    _client = None
    _db = None
    is_mock = False

    @classmethod
    def connect(cls):
        if cls._db is not None:
            return cls._db

        try:
            logger.info(f"Connecting to MongoDB at: {Config.MONGO_URI}")
            kwargs = {
                "serverSelectionTimeoutMS": 5000
            }
            try:
                import certifi
                kwargs["tlsCAFile"] = certifi.where()
            except ImportError:
                pass

            cls._client = MongoClient(Config.MONGO_URI, **kwargs)
            # Trigger quick server selection check
            cls._client.admin.command('ping')
            cls._db = cls._client[Config.DB_NAME]
            cls.is_mock = False
            logger.info("Connected successfully to live MongoDB cluster.")
            cls._setup_indexes()
        except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as e:
            logger.warning(f"MongoDB connection failed ({e}). Falling back to resilient In-Memory Mock Database.")
            cls._db = MockDatabase(Config.DB_NAME)
            cls.is_mock = True

        cls._seed_initial_data()
        return cls._db

    @classmethod
    def _setup_indexes(cls):
        if cls.is_mock:
            return
        try:
            cls._db.users.create_index("email", unique=True)
            cls._db.resumes.create_index("id", unique=True)
            cls._db.jobs.create_index("id", unique=True)
            cls._db.preferences.create_index("user_id", unique=True)
        except Exception as e:
            logger.error(f"Failed to create indexes: {e}")

    @classmethod
    def _seed_initial_data(cls):
        """Zero sandbox seeding: only real jobs populated via live job search APIs."""
        pass

    @classmethod
    def get_db(cls):
        if cls._db is None:
            return cls.connect()
        return cls._db
