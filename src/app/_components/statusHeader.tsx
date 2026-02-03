import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface StickyHeaderProps {
  heading: string;
  description?: string;
  bgColor?: string;
  borderColor?: string;
  children?: React.ReactNode;
  isSticky?: boolean;
  pageInfo?: string;
}

const StickyHeader: React.FC<StickyHeaderProps> = ({
  heading,
  description,
  bgColor = 'bg-white',
  borderColor = 'border-gray-200',
  children,
  isSticky = true,
  pageInfo
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className={`${isSticky ? 'sticky top-0 z-10' : ''} ${bgColor} border-b ${borderColor}`}>
      <div className="max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-1xl sm:text-2xl font-bold text-gray-900">{heading}</h1>
            {pageInfo && (
              <div className="relative">
                <button
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  title="Page information"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>
                {showTooltip && (
                  <div className="absolute left-0 top-8 bg-gray-900 text-white text-sm rounded-lg px-3 py-2 whitespace-nowrap shadow-lg z-50">
                    {pageInfo}
                  </div>
                )}
              </div>
            )}
          </div>
          {description && (
            <p className="mt-1 sm:mt-2 text-sm sm:text-base text-gray-600">{description}</p>
          )}
          {children && <div className="mt-4">{children}</div>}
        </div>
      </div>
    </div>
  );
};

export default StickyHeader;