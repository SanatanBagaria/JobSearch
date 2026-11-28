import React, { useState } from 'react';
import {
  FileText, Download, Trash2, CheckCircle2, Plus, Eye, Sparkles, Upload
} from 'lucide-react';
import { useJob } from '../../context/JobContext';

export function ResumeManager() {
  const { resumes, activeResume, setPrimaryResume, deleteResume, setShowUploadModal, triggerToast } = useJob();
  const [viewingResume, setViewingResume] = useState(null);

  const handleDownload = (resume) => {
    const textContent = resume.rawText || `${resume.label}\n${resume.education}\nTrack: ${resume.track}\nSkills: ${(resume.skills || []).join(', ')}`;
    const element = document.createElement('a');
    const file = new Blob([textContent], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${resume.label.replace(/\.[^/.]+$/, '')}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    triggerToast(`Downloaded ${resume.label}`, 'success');
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEAE4] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#37352F]">
            Resume Vault
          </h1>
          <p className="text-xs sm:text-sm text-[#787774] mt-0.5">
            Manage your tailored resume profiles for targeted engineering tracks
          </p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-1.5 py-1.5 px-3.5 bg-[#2E7D32] hover:bg-[#256829] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Upload Resume</span>
        </button>
      </div>

      {/* Resumes Grid / Cards */}
      {resumes.length === 0 ? (
        <div className="bg-white border border-[#ECEAE4] rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F7F6F3] text-[#2E7D32] flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-[#37352F]">Your resume vault is empty</h3>
          <p className="text-xs text-[#787774] max-w-sm mx-auto">
            Upload your technical resume (.pdf or .docx) to extract your verified skill stack and calculate candidate match percentages.
          </p>
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 py-2 px-4 bg-[#2E7D32] hover:bg-[#256829] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload First Resume</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resumes.map(resume => {
            const isActive = activeResume?.id === resume.id;

            return (
              <div
                key={resume.id}
                className={`bg-white border rounded-2xl p-5 space-y-4 transition-all duration-150 flex flex-col justify-between shadow-xs ${
                  isActive ? 'border-[#2E7D32] ring-1 ring-[#2E7D32]' : 'border-[#ECEAE4] hover:border-[#D3D0C7]'
                }`}
              >
                <div className="space-y-3">
                  {/* Title & Active Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F7F6F3] text-[#1D64B4] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#37352F] truncate">
                          {resume.label}
                        </h3>
                        <div className="text-[11px] text-[#787774]">
                          Track: <strong className="text-[#37352F]">{resume.track}</strong> • {resume.yoe} yrs
                        </div>
                      </div>
                    </div>

                    {isActive ? (
                      <span className="text-[11px] font-semibold text-[#2E7D32] bg-[#E8F5E9] px-2.5 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => setPrimaryResume(resume.id)}
                        className="text-[11px] font-medium text-[#787774] hover:text-[#37352F] bg-[#F7F6F3] hover:bg-[#EAE8E1] px-2.5 py-0.5 rounded-full transition-colors cursor-pointer shrink-0"
                      >
                        Set Active
                      </button>
                    )}
                  </div>

                  {/* Education & Estimated Market CTC */}
                  <div className="text-xs text-[#787774] bg-[#FBFBFA] p-2.5 rounded-xl border border-[#ECEAE4]">
                    <div>{resume.education || 'Technical Background'}</div>
                    <div className="text-[11px] text-[#2E7D32] font-semibold mt-0.5">
                      Est. Market CTC: {resume.estimatedLpa || '20 - 36 LPA'}
                    </div>
                  </div>

                  {/* Skills Chips */}
                  <div>
                    <div className="text-[11px] font-medium text-[#9B9A97] mb-1.5">
                      Extracted Stack ({(resume.skills || []).length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(resume.skills || []).slice(0, 8).map(s => (
                        <span
                          key={s}
                          className="bg-[#F7F6F3] text-[#37352F] px-2 py-0.5 rounded-md text-[11px] font-medium"
                        >
                          {s}
                        </span>
                      ))}
                      {(resume.skills || []).length > 8 && (
                        <span className="text-[10px] text-[#9B9A97] px-1 self-center">
                          +{resume.skills.length - 8} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons: View, Download, Delete */}
                <div className="pt-3 border-t border-[#ECEAE4] flex items-center justify-between text-xs">
                  <button
                    onClick={() => setViewingResume(resume)}
                    className="flex items-center gap-1 text-[#787774] hover:text-[#37352F] font-medium transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Details</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownload(resume)}
                      className="p-1.5 text-[#787774] hover:text-[#37352F] hover:bg-[#F7F6F3] rounded-lg transition-colors cursor-pointer"
                      title="Download resume text"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => deleteResume(resume.id)}
                      className="p-1.5 text-[#787774] hover:text-[#C62828] hover:bg-[#FFEBEE] rounded-lg transition-colors cursor-pointer"
                      title="Delete resume"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View Details Modal */}
      {viewingResume && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#ECEAE4] rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#ECEAE4] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#37352F]">{viewingResume.label}</h3>
                <p className="text-xs text-[#787774]">{viewingResume.education} • {viewingResume.track}</p>
              </div>
              <button
                onClick={() => setViewingResume(null)}
                className="text-xs font-semibold px-2 py-1 bg-[#F7F6F3] rounded-lg hover:bg-[#EAE8E1] cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {viewingResume.highlights && viewingResume.highlights.length > 0 && (
                <div>
                  <span className="font-semibold text-[#37352F]">Highlights &amp; Impact:</span>
                  <ul className="list-disc list-inside space-y-1 mt-1 text-[#787774]">
                    {viewingResume.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <span className="font-semibold text-[#37352F]">Indexed Skills:</span>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {(viewingResume.skills || []).map(s => (
                    <span key={s} className="bg-[#F7F6F3] text-[#37352F] px-2 py-0.5 rounded-md text-[11px]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {viewingResume.rawText && (
                <div className="pt-2">
                  <span className="font-semibold text-[#37352F]">Raw Text Buffer:</span>
                  <pre className="mt-1 p-3 bg-[#FBFBFA] border border-[#ECEAE4] rounded-xl text-[11px] font-mono whitespace-pre-wrap text-[#787774] max-h-48 overflow-y-auto">
                    {viewingResume.rawText}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
