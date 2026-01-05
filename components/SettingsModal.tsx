
import React, { useState, useEffect } from 'react';
import { googleSync } from '../googleContactsService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [clientId, setClientId] = useState('');
  const [currentOrigin, setCurrentOrigin] = useState('');

  useEffect(() => {
    if (isOpen) {
      setClientId(googleSync.getClientId());
      setCurrentOrigin(window.location.origin);
    }
  }, [isOpen]);

  const handleSave = () => {
    googleSync.setClientId(clientId.trim());
    onClose();
    alert("Google Client ID가 저장되었습니다. 이제 동기화를 시도해보세요.");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("주소가 복사되었습니다.");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-xl font-bold text-slate-800">Google API 연동 설정</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Client ID Input */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Google OAuth Client ID</label>
            <input 
              type="text"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="000000000000-xxxxxxxx.apps.googleusercontent.com"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-mono"
            />
          </div>

          {/* Critical: Origin fix for 400 error */}
          <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200">
            <h4 className="text-sm font-bold text-amber-800 mb-2 flex items-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.401 3.003ZM12 8.25a.75.75 0 0 1 .75.75v3.75a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" clipRule="evenodd" />
              </svg>
              <span>400 에러(redirect_uri_mismatch) 해결 방법</span>
            </h4>
            <p className="text-xs text-amber-700 leading-relaxed mb-3">
              구글 클라우드 콘솔에서 아래 주소를 <b>'승인된 자바스크립트 원본'</b>에 반드시 추가해야 합니다.
            </p>
            <div className="flex items-center space-x-2">
              <code className="flex-1 bg-white px-3 py-2 rounded-lg border border-amber-200 text-[11px] font-mono text-amber-900 truncate">
                {currentOrigin}
              </code>
              <button 
                onClick={() => copyToClipboard(currentOrigin)}
                className="px-3 py-2 bg-amber-600 text-white text-[11px] font-bold rounded-lg hover:bg-amber-700 transition-colors"
              >
                복사
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-800">상세 설정 가이드</h4>
            <ol className="text-xs text-slate-600 space-y-2 list-decimal ml-4">
              <li><a href="https://console.cloud.google.com/" target="_blank" className="text-indigo-600 underline font-bold">Google Cloud Console</a> 접속</li>
              <li>API 및 서비스 &gt; 사용자 인증 정보 &gt; <b>OAuth 2.0 클라이언트 ID</b> 편집</li>
              <li><b>승인된 자바스크립트 원본</b> 섹션에 위에서 복사한 주소 추가</li>
              <li><b>승인된 리디렉션 URI</b> 섹션에도 동일하게 위 주소 추가 (필요한 경우)</li>
              <li>저장 후 1~5분 뒤에 다시 시도하세요.</li>
            </ol>
          </div>
        </div>

        <div className="p-6 bg-slate-50 flex space-x-3">
          <button 
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-white transition-all"
          >
            취소
          </button>
          <button 
            onClick={handleSave}
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all"
          >
            저장 및 적용
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
