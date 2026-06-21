import { Users } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color?: string;
  className?: string;
}

export const StatCard = ({ 
  label, 
  value, 
  icon, 
  color = 'text-gray-900',
  className = ''
}: StatCardProps) => (
  // Reduced from rounded-xl to rounded-lg
  <div className={`bg-white p-4 rounded-lg shadow-sm border border-gray-200 ${className}`}>
    <div className="flex items-center justify-between">
      <div className="min-w-0">
        <p className="text-sm text-gray-500 truncate">{label}</p>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
      </div>
      <div className="shrink-0 ml-2">
        {icon}
      </div>
    </div>
  </div>
);

interface InfoBlockProps {
  icon: React.ElementType;
  label: string;
  value?: string | number | null;
  className?: string;
}

export const InfoBlock = ({ 
  icon: Icon, 
  label, 
  value,
  className = ''
}: InfoBlockProps) => (
  value ? (
    // Reduced from rounded-lg to rounded-md
    <div className={`flex items-start gap-3 p-3 bg-white rounded-md border border-gray-200 shadow-sm ${className}`}>
      <Icon className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-medium text-gray-900 truncate mt-0.5">{value}</p>
      </div>
    </div>
  ) : null
);

export const LoadingUI = () => (
  <div className="flex flex-col items-center justify-center py-12">
    <div className="relative">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-200"></div>
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
    </div>
    <p className="text-gray-600 mt-4 animate-pulse text-sm">Loading team information...</p>
  </div>
);

export const ErrorUI = () => (
  <div className="text-center py-12">
    {/* Reduced badge container from rounded-full to rounded-lg */}
    <div className="p-4 bg-red-100 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
      <Users className="w-8 h-8 text-red-500" />
    </div>
    <p className="text-gray-600 font-medium">Error loading team data</p>
    <p className="text-gray-400 text-sm mt-1">Please refresh or try again later</p>
  </div>
);

export const EmptyUI = () => (
  <div className="text-center py-12 px-4">
    {/* Reduced badge container from rounded-full to rounded-lg */}
    <div className="p-4 bg-gray-100 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
      <Users className="w-8 h-8 text-gray-400" />
    </div>
    <p className="text-gray-500 font-medium">No team assignment discovered</p>
    <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto">
      You are currently not registered under an active Team. If you believe this is an error, please contact your administrator.
    </p>
  </div>
);