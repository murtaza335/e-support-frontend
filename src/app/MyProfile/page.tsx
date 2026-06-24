'use client';
import { api } from '~/trpc/react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  User, Mail, Phone, Calendar, Clock,
  Shield, Building, AlertCircle, Settings,
  MapPin, Briefcase, Award, Globe
} from 'lucide-react';
import { useUser } from '@clerk/nextjs';
import Image from 'next/image';
import Loader from '../_components/Loader';
import LoginRequired from '../_components/unauthorized/loginToContinue';
import Unauthorized from '../_components/unauthorized/unauthorized';
import { useUserStore } from '~/store/user-metadata-store';

// profile loading skeleton
// Add this component before the return statement in MyProfilePage
const ProfileSkeleton = () => (
  <div className="min-h-screen pb-20 bg-gray-50 animate-pulse">
    {/* Header Skeleton */}
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="py-4 sm:py-6">
          <div className="h-8 bg-gray-200 rounded w-48 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-96"></div>
        </div>
      </div>
    </div>

    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
        {/* Profile Card Skeleton */}
        <div className="lg:col-span-1 space-y-4 sm:space-y-6">
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="p-4 sm:p-6 text-center">
              <div className="w-24 h-24 bg-gray-200 rounded-full mx-auto mb-4"></div>
              <div className="h-6 bg-gray-200 rounded w-32 mx-auto mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-24 mx-auto mb-4"></div>
              <div className="h-8 bg-gray-200 rounded w-28 mx-auto mb-4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
              </div>
            </div>
          </div>

          {/* Account Overview Skeleton */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
              <div className="h-6 bg-gray-200 rounded w-40"></div>
            </div>
            <div className="p-4 sm:p-6 space-y-3">
              <div className="h-20 bg-gray-200 rounded"></div>
              <div className="h-20 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>

        {/* Detailed Information Skeleton */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
              <div className="h-6 bg-gray-200 rounded w-48 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-64"></div>
            </div>
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className={i === 2 || i === 7 ? "sm:col-span-2" : ""}>
                    <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                    <div className="h-14 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default function MyProfilePage() {
  const router = useRouter();
  // const { isLoaded, isSignedIn, user } = useUser();
  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  
  const userRole = user?.role ?? 'user'; // Default to 'user' if role is not set

  // fetching the user info for the profile page
  const { data: userInfo, isLoading, isError, refetch } = api.users.getMyInfo.useQuery(undefined, {
    enabled: !!user
  });


  // useeffect to redirect if not signed in: will run once the clerk is loaded completely
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  // add the check for the user loading from clerk
  // below 4 if's are used to handle the loading state, unauthorized access, and user role verification
  // and the same is being used in all the dashboard pages
  if (!isLoaded) {
    return <div className="flex min-h-screen items-center justify-center">
      <Loader />
      <p className="text-gray-500 pl-5">Please wait, while we authorize you...</p>
    </div>;
  }
  if (!isSignedIn) {
    // Redirect handled in useEffect
    return null
  }

  if (!user || !userInfo) {
    // Clerk user still hydrating
    return (
      <ProfileSkeleton />
    )
  }

  if (user.role !== 'manager' && user.role !== 'employee' && user.role !== 'worker' && user.role !== 'admin') {
    return <Unauthorized />
  }


  if (isError || !userInfo?.data) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center max-w-md">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Unable to Load Profile</h3>
            <p className="text-gray-600 mb-6">We encountered an issue while loading your profile information.</p>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Settings className="w-4 h-4" />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getRoleColor = (role: string) => {
    const colors = {
      admin: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      manager: 'bg-blue-50 text-blue-700 border-blue-200',
      employee: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      worker: 'bg-amber-50 text-amber-700 border-amber-200'
    };
    return colors[role as keyof typeof colors] || colors.employee;
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <Shield className="w-4 h-4" />;
      case 'manager':
        return <Building className="w-4 h-4" />;
      case 'employee':
        return <Briefcase className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  // const getApprovalStatus = (status: 0 | 1 | 2) => {
  //   switch (status) {
  //     case 1:
  //       return {
  //         label: 'Approved',
  //         color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  //         icon: <CheckCircle2 className="w-4 h-4" />
  //       };
  //     case 2:
  //       return {
  //         label: 'Declined',
  //         color: 'bg-red-50 text-red-700 border-red-200',
  //         icon: <XCircle className="w-4 h-4" />
  //       };
  //     default:
  //       return {
  //         label: 'Pending',
  //         color: 'bg-amber-50 text-amber-700 border-amber-200',
  //         icon: <Timer className="w-4 h-4" />
  //       };
  //   }
  // };

  const getInitials = (firstName: string, lastName: string) => {
    const first = firstName && firstName.length > 0 ? firstName[0] : '';
    const last = lastName && lastName.length > 0 ? lastName[0] : '';
    return (`${first ?? ''}${last ?? ''}`).toUpperCase();
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatLastUpdated = (date: Date | string) => {
    const now = new Date();
    const updated = new Date(date);
    const diffInHours = Math.floor((now.getTime() - updated.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)} days ago`;
    return formatDate(updated);
  };


  const userData = userInfo.data;


  return (



    <div className="min-h-screen pb-20 bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="py-4 sm:py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900 truncate">My Profile</h1>
                  <p className="text-sm sm:text-base text-gray-600 mt-1">Manage your personal information and account settings</p>
                </div>
              </div>
              {/* <button className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                <Edit3 className="w-4 h-4" />
                Edit Profile
              </button> */}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
          {/* Profile Overview */}
          <div className="lg:col-span-1 space-y-4 sm:space-y-6">
            {/* Profile Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="p-4 sm:p-6 text-center">
                <div className="relative inline-block mb-3 sm:mb-4">
                  {userData.picUrl ? (
                    <Image
                      src={userData.picUrl}
                      alt="Profile"
                      width={96}
                      height={96}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-4 border-white shadow-lg"
                      onError={(e) => {
                        // Fallback to initials if image fails to load
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent) {
                          parent.innerHTML = `
                            <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gray-200 border-4 border-white shadow-lg flex items-center justify-center">
                              <span class="text-xl sm:text-2xl font-bold text-gray-600">${getInitials(userData.firstName, userData.lastName)}</span>
                            </div>
                          `;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gray-200 border-4 border-white shadow-lg flex items-center justify-center">
                      <span className="text-xl sm:text-2xl font-bold text-gray-600">{getInitials(userData.firstName, userData.lastName)}</span>
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 bg-green-500 rounded-full border-2 border-white"></div>
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-1">
                  {`${userData.firstName} ${userData.lastName}`}
                </h2>
                {userData.designation && (
                  <p className="text-sm sm:text-base text-gray-600 mb-3">{userData.designation}</p>
                )}

                <div className="flex flex-col gap-2 mb-3 sm:mb-4">
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-medium ${getRoleColor(userData.role)}`}>
                    {getRoleIcon(userData.role)}
                    <span>{userData.role.charAt(0).toUpperCase() + userData.role.slice(1)}</span>
                  </div>
                  {/* <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-medium ${getApprovalStatus(userData.is_approved).color}`}>
                    {getApprovalStatus(userData.is_approved).icon}
                    <span>{getApprovalStatus(userData.is_approved).label}</span>
                  </div> */}
                </div>

                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center justify-center gap-2">
                    <Mail className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{userData.email}</span>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <span>{userData.phone}</span>
                  </div>
                  {userData.department && (
                    <div className="flex items-center justify-center gap-2">
                      <Building className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{userData.department}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Account Stats */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Award className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
                  Account Overview
                </h3>
              </div>
              <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm text-gray-600">Member Since</p>
                      <p className="text-sm sm:text-base font-semibold text-gray-900 truncate">{formatDate(userData.createdAt)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm text-gray-600">Last Updated</p>
                      <p className="text-sm sm:text-base font-semibold text-gray-900 truncate">{formatLastUpdated(userData.updatedAt)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            {/* <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
                  Quick Actions
                </h3>
              </div>
              <div className="p-4 sm:p-6 space-y-1 sm:space-y-2">
                <button className="w-full flex items-center gap-3 p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
                  <Edit3 className="w-5 h-5 text-gray-600" />
                  <span className="font-medium text-gray-700">Edit Profile</span>
                </button>
                <button className="w-full flex items-center gap-2 sm:gap-3 p-2 sm:p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                  <span className="text-sm sm:text-base font-medium text-gray-700">Security Settings</span>
                </button>
                <button className="w-full flex items-center gap-2 sm:gap-3 p-2 sm:p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
                  <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                  <span className="text-sm sm:text-base font-medium text-gray-700">Privacy Settings</span>
                </button>
              </div>
            </div> */}
          </div>

          {/* Detailed Information */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 flex items-center gap-2">
                  <User className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                  Personal Information
                </h3>
                <p className="text-sm sm:text-base text-gray-600 mt-1">Your current personal information and contact details</p>
              </div>

              <div className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  {/* First Name */}
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      First Name
                    </label>
                    <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <User className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 font-medium truncate">{userData.firstName}</span>
                    </div>
                  </div>

                  {/* Last Name */}
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      Last Name
                    </label>
                    <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <User className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 font-medium truncate">{userData.lastName}</span>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      Email Address
                    </label>
                    <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 font-medium truncate">{userData.email}</span>
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 font-medium">{userData.phone ?? 'Not provided'}</span>
                    </div>
                  </div>

                  {/* Department */}
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      Department
                    </label>
                    <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <Building className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 font-medium truncate">{userData.department ?? 'Not assigned'}</span>
                    </div>
                  </div>

                  {/* Designation */}

                  {userRole !== 'manager' && userRole !== 'worker' && <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      Job Title
                    </label>
                    <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 font-medium truncate">{userData.designation ?? 'Not specified'}</span>
                    </div>
                  </div>}

                  {/* Office Number */}
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      Office Number
                    </label>
                    <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600 flex-shrink-0" />
                      <span className="text-sm sm:text-base text-gray-900 font-medium">{userData.officeNumber ?? 'Not assigned'}</span>
                    </div>
                  </div>

                  {/* Role */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      Role & Status
                    </label>
                    <div className="flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                        {getRoleIcon(userData.role)}
                        <span className="text-sm sm:text-base text-gray-900 font-medium truncate">{userData.role.charAt(0).toUpperCase() + userData.role.slice(1)}</span>
                      </div>
                      <div className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium border flex-shrink-0 ${getRoleColor(userData.role)}`}>
                        Active
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}