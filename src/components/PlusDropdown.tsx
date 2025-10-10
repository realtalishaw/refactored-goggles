import React, { useRef, useEffect } from 'react';
import { Plus, Paperclip, Search } from 'lucide-react';

interface PlusDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadFiles: () => void;
  onSelectApps: () => void;
}

const PlusDropdown: React.FC<PlusDropdownProps> = ({
  isOpen,
  onClose,
  onUploadFiles,
  onSelectApps
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={dropdownRef}
      className="absolute left-0 top-full mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-xl z-50"
    >
      <div className="py-2">
        {/* Add photos & files */}
        <button
          onClick={() => {
            onUploadFiles();
            onClose();
          }}
          className="w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
        >
          <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Paperclip className="w-4 h-4 text-gray-600" />
          </div>
          <div>
            <div className="font-medium text-gray-900 text-sm">Add photos & files</div>
            <div className="text-xs text-gray-500">Upload from your device</div>
          </div>
        </button>

        {/* Divider */}
        <div className="border-t border-gray-100 my-2"></div>

        {/* Select apps */}
        <button
          onClick={() => {
            onSelectApps();
            onClose();
          }}
          className="w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
        >
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Search className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <div className="font-medium text-gray-900 text-sm">Select apps</div>
            <div className="text-xs text-gray-500">Choose from connected services</div>
          </div>
        </button>
      </div>
    </div>
  );
};

export default PlusDropdown;
