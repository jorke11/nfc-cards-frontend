"use client";

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Check, X, AlertCircle, Plus, Trash2, ExternalLink, User, PawPrint, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/use-debounce';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ImageUpload } from '@/components/profile/image-upload';
import { SocialLinksForm } from '@/components/profile/social-links-form';
import { ThemeCustomizer } from '@/components/profile/theme-customizer';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Labels change per profile type, but reuse the same underlying fields
const PROFILE_TYPE_LABELS: Record<
  string,
  { jobTitle: string; jobTitlePlaceholder: string; company: string; companyPlaceholder: string; bio: string; bioPlaceholder: string }
> = {
  personal: {
    jobTitle: 'Job Title',
    jobTitlePlaceholder: 'Software Engineer',
    company: 'Company',
    companyPlaceholder: 'Acme Inc.',
    bio: 'Bio',
    bioPlaceholder: 'Tell us about yourself...',
  },
  pet: {
    jobTitle: 'Breed',
    jobTitlePlaceholder: 'Golden Retriever',
    company: 'Owner',
    companyPlaceholder: 'Jane Doe',
    bio: 'About',
    bioPlaceholder: 'Tell us about your pet...',
  },
  business: {
    jobTitle: 'Category',
    jobTitlePlaceholder: 'Restaurant',
    company: 'Business Name',
    companyPlaceholder: 'The Corner Bistro',
    bio: 'Description',
    bioPlaceholder: 'Describe your business...',
  },
};

const PROFILE_TYPE_OPTIONS: {
  value: 'personal' | 'pet' | 'business';
  label: string;
  icon: typeof User;
  selectedClass: string;
}[] = [
  {
    value: 'personal',
    label: 'Personal',
    icon: User,
    selectedClass: 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  {
    value: 'pet',
    label: 'Pet',
    icon: PawPrint,
    selectedClass: 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  {
    value: 'business',
    label: 'Business',
    icon: Briefcase,
    selectedClass: 'border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
];

// Zod schema matching backend DTOs
const profileSchema = z.object({
  profileType: z.enum(['personal', 'pet', 'business']),
  businessMode: z.enum(['menu', 'pdf']).optional().nullable(),
  menuItems: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        price: z.string().optional(),
        category: z.string().optional(),
      })
    )
    .optional(),
  menuPdfUrl: z.string().optional().nullable(),
  menuPdfLabel: z.string().max(100).optional().nullable(),
  documentUrl: z.string().optional().nullable(),
  documentLabel: z.string().max(100).optional().nullable(),
  redirectTarget: z
    .enum(['profile', 'instagram', 'youtube', 'tiktok', 'linkedin', 'document', 'menu_pdf'])
    .optional(),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username must be at most 50 characters')
    .regex(/^[a-z0-9-]+$/, 'Username can only contain lowercase letters, numbers, and hyphens')
    .optional(),
  jobTitle: z.string().max(150).optional(),
  company: z.string().max(150).optional(),
  bio: z.string().optional(),
  phone: z.string().max(50).optional(),
  phones: z.array(z.object({ label: z.string(), number: z.string() })).optional(),
  emailPublic: z.string().email('Invalid email').optional().or(z.literal('')),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
  photoUrl: z.string().optional(),
  socialLinks: z
    .object({
      twitter: z.string().url('Invalid URL').optional().or(z.literal('')),
      linkedin: z.string().url('Invalid URL').optional().or(z.literal('')),
      github: z.string().url('Invalid URL').optional().or(z.literal('')),
      facebook: z.string().url('Invalid URL').optional().or(z.literal('')),
      instagram: z.string().url('Invalid URL').optional().or(z.literal('')),
      youtube: z.string().url('Invalid URL').optional().or(z.literal('')),
      tiktok: z.string().url('Invalid URL').optional().or(z.literal('')),
    })
    .optional(),
  themeSettings: z
    .object({
      primaryColor: z.string().optional(),
      backgroundColor: z.string().optional(),
    })
    .optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function ProfileEditorPage() {
  const queryClient = useQueryClient();
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [initialUsername, setInitialUsername] = useState<string>('');
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [isUploadingDocument, setIsUploadingDocument] = useState(false);

  // Fetch existing profile data
  const { data: profileData, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await apiClient.profiles.getMyProfile();
      return response.data;
    },
  });

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      profileType: 'personal',
      businessMode: null,
      menuItems: [],
      menuPdfUrl: '',
      menuPdfLabel: '',
      documentUrl: '',
      documentLabel: '',
      redirectTarget: 'profile',
      firstName: '',
      lastName: '',
      username: '',
      jobTitle: '',
      company: '',
      bio: '',
      phone: '',
      phones: [],
      emailPublic: '',
      website: '',
      photoUrl: '',
      socialLinks: {
        twitter: '',
        linkedin: '',
        github: '',
        facebook: '',
        instagram: '',
        youtube: '',
        tiktok: '',
      },
      themeSettings: {
        primaryColor: '#3b82f6',
        backgroundColor: '#ffffff',
      },
    },
  });

  // Set form data when profile loads — skip if user has unsaved changes
  useEffect(() => {
    if (profileData && !form.formState.isDirty) {
      const profile = profileData;
      form.reset({
        profileType: profile.profileType || 'personal',
        businessMode: profile.businessMode || null,
        menuItems: profile.menuItems || [],
        menuPdfUrl: profile.menuPdfUrl || '',
        menuPdfLabel: profile.menuPdfLabel || '',
        documentUrl: profile.documentUrl || '',
        documentLabel: profile.documentLabel || '',
        redirectTarget: profile.redirectTarget || 'profile',
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        username: profile.username || '',
        jobTitle: profile.jobTitle || '',
        company: profile.company || '',
        bio: profile.bio || '',
        phone: profile.phone || '',
        phones: profile.phones || [],
        emailPublic: profile.emailPublic || '',
        website: profile.website || '',
        photoUrl: profile.photoUrl || '',
        socialLinks: profile.socialLinks || {
          twitter: '',
          linkedin: '',
          github: '',
          facebook: '',
          instagram: '',
        },
        themeSettings: profile.themeSettings || {
          primaryColor: '#3b82f6',
          backgroundColor: '#ffffff',
        },
      });
      setInitialUsername(profile.username || '');
    }
  }, [profileData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Username availability check with debouncing
  const username = form.watch('username');
  const debouncedUsername = useDebounce(username, 500);

  useEffect(() => {
    const checkUsername = async () => {
      if (!debouncedUsername || debouncedUsername.length < 3) {
        setUsernameAvailable(null);
        return;
      }

      // Don't check if it's the same as the initial username
      if (debouncedUsername === initialUsername) {
        setUsernameAvailable(true);
        return;
      }

      // Validate format before checking availability
      if (!/^[a-z0-9-]+$/.test(debouncedUsername)) {
        setUsernameAvailable(null);
        return;
      }

      setIsCheckingUsername(true);
      try {
        const response = await apiClient.profiles.checkUsernameAvailability(debouncedUsername);
        setUsernameAvailable(response.data.available);
      } catch (error) {
        console.error('Username check error:', error);
        setUsernameAvailable(null);
      } finally {
        setIsCheckingUsername(false);
      }
    };

    checkUsername();
  }, [debouncedUsername, initialUsername]);

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      // Remove empty strings and convert to undefined for optional fields
      const cleanData = Object.fromEntries(
        Object.entries(data).map(([key, value]) => {
          if (value === '') return [key, undefined];
          if (Array.isArray(value)) return [key, value]; // pass arrays through as-is
          if (typeof value === 'object' && value !== null) {
            const cleanedObj = Object.fromEntries(
              Object.entries(value).filter(([, v]) => v !== '')
            );
            return [key, Object.keys(cleanedObj).length > 0 ? cleanedObj : undefined];
          }
          return [key, value];
        })
      );

      const response = await apiClient.profiles.updateProfile(cleanData);
      return response.data;
    },
    onSuccess: (savedProfile) => {
      toast.success('Profile updated successfully');
      // Reset form with saved data so isDirty becomes false
      form.reset({
        profileType: savedProfile.profileType || 'personal',
        businessMode: savedProfile.businessMode || null,
        menuItems: savedProfile.menuItems || [],
        menuPdfUrl: savedProfile.menuPdfUrl || '',
        menuPdfLabel: savedProfile.menuPdfLabel || '',
        documentUrl: savedProfile.documentUrl || '',
        documentLabel: savedProfile.documentLabel || '',
        redirectTarget: savedProfile.redirectTarget || 'profile',
        firstName: savedProfile.firstName || '',
        lastName: savedProfile.lastName || '',
        username: savedProfile.username || '',
        jobTitle: savedProfile.jobTitle || '',
        company: savedProfile.company || '',
        bio: savedProfile.bio || '',
        phone: savedProfile.phone || '',
        phones: savedProfile.phones || [],
        emailPublic: savedProfile.emailPublic || '',
        website: savedProfile.website || '',
        photoUrl: savedProfile.photoUrl || '',
        socialLinks: savedProfile.socialLinks || {
          twitter: '',
          linkedin: '',
          github: '',
          facebook: '',
          instagram: '',
          youtube: '',
          tiktok: '',
        },
        themeSettings: savedProfile.themeSettings || { primaryColor: '#3b82f6', backgroundColor: '#ffffff' },
      });
      setInitialUsername(savedProfile.username || '');
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to update profile';
      toast.error(message);
    },
  });

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setIsUploadingPdf(true);
    try {
      const { data } = await apiClient.storage.getUploadUrl(file.name, file.type);
      const { uploadUrl, fileUrl } = data;

      await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      form.setValue('menuPdfUrl', fileUrl, { shouldDirty: true });
      if (!form.getValues('menuPdfLabel')) {
        form.setValue('menuPdfLabel', 'View Menu / Services', { shouldDirty: true });
      }
      toast.success('PDF uploaded successfully');
    } catch (error) {
      console.error('PDF upload error:', error);
      toast.error('Failed to upload PDF');
    } finally {
      setIsUploadingPdf(false);
      event.target.value = '';
    }
  };

  const handleDocumentUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setIsUploadingDocument(true);
    try {
      const { data } = await apiClient.storage.getUploadUrl(file.name, file.type);
      const { uploadUrl, fileUrl } = data;

      await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      form.setValue('documentUrl', fileUrl, { shouldDirty: true });
      if (!form.getValues('documentLabel')) {
        form.setValue('documentLabel', 'Curriculum', { shouldDirty: true });
      }
      toast.success('Document uploaded successfully');
    } catch (error) {
      console.error('Document upload error:', error);
      toast.error('Failed to upload document');
    } finally {
      setIsUploadingDocument(false);
      event.target.value = '';
    }
  };

  const onSubmit = (data: ProfileFormData) => {
    // Check username availability before submitting
    if (data.username && data.username !== initialUsername && usernameAvailable === false) {
      toast.error('Username is not available');
      return;
    }

    updateProfileMutation.mutate(data);
  };

  const isFormChanged = form.formState.isDirty;
  const isFormValid = form.formState.isValid;

  if (isLoadingProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentProfileType = form.watch('profileType') || 'personal';
  const typeLabels = PROFILE_TYPE_LABELS[currentProfileType] || PROFILE_TYPE_LABELS.personal;
  const currentBusinessMode = form.watch('businessMode');

  const publicProfilePath = profileData
    ? profileData.username
      ? `/${profileData.username}`
      : `/p/${profileData.uniqueId}`
    : null;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Edit Profile</h1>
          <p className="text-gray-500 mt-2">
            Manage your digital profile information and customize your public page
          </p>
        </div>

        {publicProfilePath && (
          <Button variant="outline" asChild>
            <Link href={publicProfilePath} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              View Profile
            </Link>
          </Button>
        )}
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Profile Type */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Type</CardTitle>
              <CardDescription>
                Choose what kind of profile this is — it changes the labels and options below
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="profileType"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="grid grid-cols-3 gap-3">
                        {PROFILE_TYPE_OPTIONS.map(({ value, label, icon: Icon, selectedClass }) => {
                          const selected = field.value === value;
                          return (
                            <button
                              key={value}
                              type="button"
                              onClick={() => field.onChange(value)}
                              className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 shadow-sm transition-all ${
                                selected
                                  ? `${selectedClass} scale-[1.02] shadow-md`
                                  : 'border-muted text-muted-foreground hover:border-primary/50 hover:bg-muted/50'
                              }`}
                            >
                              <Icon className="h-6 w-6" />
                              <span className="text-sm font-medium">{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Profile Photo */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Photo</CardTitle>
              <CardDescription>
                Upload a professional photo for your digital profile
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="photoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <ImageUpload
                        value={field.value}
                        onChange={async (url) => {
                          field.onChange(url);
                          try {
                            await apiClient.profiles.updateProfile({ photoUrl: url });
                            queryClient.invalidateQueries({ queryKey: ['profile'] });
                          } catch {
                            toast.error('Failed to save photo');
                          }
                        }}
                        onDelete={async () => {
                          field.onChange('');
                          try {
                            await apiClient.profiles.updateProfile({ photoUrl: null });
                            queryClient.invalidateQueries({ queryKey: ['profile'] });
                          } catch {
                            toast.error('Failed to remove photo');
                          }
                        }}
                        fallback={`${form.watch('firstName')?.[0] || 'U'}${form.watch('lastName')?.[0] || ''}`}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Your basic profile details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormDescription className="text-xs">
                      Your unique profile URL (lowercase letters, numbers, and hyphens only)
                    </FormDescription>
                    <FormControl>
                      <div className="relative">
                        <Input
                          placeholder="johndoe"
                          {...field}
                          value={field.value || ''}
                          className="pr-10"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          {isCheckingUsername && (
                            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                          )}
                          {!isCheckingUsername && usernameAvailable === true && field.value && (
                            <Check className="h-4 w-4 text-green-600" />
                          )}
                          {!isCheckingUsername && usernameAvailable === false && field.value && (
                            <X className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                      </div>
                    </FormControl>
                    {!isCheckingUsername && usernameAvailable === false && field.value && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Username is already taken
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="jobTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{typeLabels.jobTitle}</FormLabel>
                      <FormControl>
                        <Input placeholder={typeLabels.jobTitlePlaceholder} {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="company"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{typeLabels.company}</FormLabel>
                      <FormControl>
                        <Input placeholder={typeLabels.companyPlaceholder} {...field} value={field.value || ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{typeLabels.bio}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={typeLabels.bioPlaceholder}
                        className="min-h-24 resize-none"
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>
                How people can reach you
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 (555) 123-4567" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Additional phones */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Additional Phones</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const current = form.getValues('phones') || [];
                      form.setValue('phones', [...current, { label: 'Mobile', number: '' }], { shouldDirty: true });
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add Phone
                  </Button>
                </div>
                {(form.watch('phones') || []).map((_, index) => (
                  <div key={index} className="flex gap-2 items-start">
                    <Input
                      placeholder="Label (Mobile, Work…)"
                      value={form.watch(`phones.${index}.label`) || ''}
                      onChange={(e) => {
                        const phones = [...(form.getValues('phones') || [])];
                        phones[index] = { ...phones[index], label: e.target.value };
                        form.setValue('phones', phones, { shouldDirty: true });
                      }}
                      className="w-32 shrink-0"
                    />
                    <Input
                      placeholder="+1 (555) 000-0000"
                      value={form.watch(`phones.${index}.number`) || ''}
                      onChange={(e) => {
                        const phones = [...(form.getValues('phones') || [])];
                        phones[index] = { ...phones[index], number: e.target.value };
                        form.setValue('phones', phones, { shouldDirty: true });
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const phones = (form.getValues('phones') || []).filter((_, i) => i !== index);
                        form.setValue('phones', phones, { shouldDirty: true });
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>

              <FormField
                control={form.control}
                name="emailPublic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Public Email</FormLabel>
                    <FormDescription className="text-xs">
                      Email address to display on your public profile
                    </FormDescription>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="john@example.com"
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input
                        type="url"
                        placeholder="https://johndoe.com"
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Document (CV / Portfolio) — personal profiles only */}
          {currentProfileType === 'personal' && (
          <Card>
            <CardHeader>
              <CardTitle>Document (CV / Portfolio)</CardTitle>
              <CardDescription>
                Upload a PDF — like your résumé or a services portfolio — and choose the label shown on your public profile
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="documentLabel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Button Label</FormLabel>
                    <FormDescription className="text-xs">
                      e.g. &quot;Curriculum&quot; or &quot;Portafolio de servicios&quot;
                    </FormDescription>
                    <FormControl>
                      <Input placeholder="Curriculum" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-3">
                <p className="text-sm font-medium">PDF File</p>
                <Input
                  type="file"
                  accept="application/pdf"
                  onChange={handleDocumentUpload}
                  disabled={isUploadingDocument}
                />
                {isUploadingDocument && (
                  <p className="text-sm text-gray-500 flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                  </p>
                )}
                {form.watch('documentUrl') && (
                  <div className="flex items-center gap-3">
                    <a
                      href={form.watch('documentUrl') || undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary underline"
                    >
                      View uploaded document
                    </a>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                      onClick={() => {
                        form.setValue('documentUrl', null, { shouldDirty: true });
                        form.setValue('documentLabel', '', { shouldDirty: true });
                      }}
                    >
                      <Trash2 className="h-4 w-4 mr-1" /> Remove
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          )}

          {/* Business Details */}
          {currentProfileType === 'business' && (
            <Card>
              <CardHeader>
                <CardTitle>Business Details</CardTitle>
                <CardDescription>
                  Show a menu or a PDF of your services on your public profile
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="businessMode"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Tabs
                          value={field.value || 'menu'}
                          onValueChange={(value) => field.onChange(value)}
                        >
                          <TabsList>
                            <TabsTrigger value="menu">Menu</TabsTrigger>
                            <TabsTrigger value="pdf">PDF</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </FormControl>
                    </FormItem>
                  )}
                />

                {currentBusinessMode === 'pdf' ? (
                  <div className="space-y-3">
                    <FormField
                      control={form.control}
                      name="menuPdfLabel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Button Label</FormLabel>
                          <FormDescription className="text-xs">
                            e.g. &quot;View Menu / Services&quot;
                          </FormDescription>
                          <FormControl>
                            <Input placeholder="View Menu / Services" {...field} value={field.value || ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <p className="text-sm font-medium">Menu / Services PDF</p>
                    <Input
                      type="file"
                      accept="application/pdf"
                      onChange={handlePdfUpload}
                      disabled={isUploadingPdf}
                    />
                    {isUploadingPdf && (
                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                      </p>
                    )}
                    {form.watch('menuPdfUrl') && (
                      <div className="flex items-center gap-3">
                        <a
                          href={form.watch('menuPdfUrl') || undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary underline"
                        >
                          View uploaded PDF
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => {
                            form.setValue('menuPdfUrl', null, { shouldDirty: true });
                            form.setValue('menuPdfLabel', '', { shouldDirty: true });
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" /> Remove
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">Menu Items</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const current = form.getValues('menuItems') || [];
                          form.setValue(
                            'menuItems',
                            [...current, { name: '', description: '', price: '', category: '' }],
                            { shouldDirty: true }
                          );
                        }}
                      >
                        <Plus className="h-4 w-4 mr-1" /> Add Item
                      </Button>
                    </div>
                    {(form.watch('menuItems') || []).map((_, index) => (
                      <div key={index} className="grid gap-2 sm:grid-cols-[2fr_1fr_2fr_auto] items-start border rounded-lg p-3">
                        <Input
                          placeholder="Item name"
                          value={form.watch(`menuItems.${index}.name`) || ''}
                          onChange={(e) => {
                            const items = [...(form.getValues('menuItems') || [])];
                            items[index] = { ...items[index], name: e.target.value };
                            form.setValue('menuItems', items, { shouldDirty: true });
                          }}
                        />
                        <Input
                          placeholder="Price"
                          value={form.watch(`menuItems.${index}.price`) || ''}
                          onChange={(e) => {
                            const items = [...(form.getValues('menuItems') || [])];
                            items[index] = { ...items[index], price: e.target.value };
                            form.setValue('menuItems', items, { shouldDirty: true });
                          }}
                        />
                        <Input
                          placeholder="Description"
                          value={form.watch(`menuItems.${index}.description`) || ''}
                          onChange={(e) => {
                            const items = [...(form.getValues('menuItems') || [])];
                            items[index] = { ...items[index], description: e.target.value };
                            form.setValue('menuItems', items, { shouldDirty: true });
                          }}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            const items = (form.getValues('menuItems') || []).filter((_, i) => i !== index);
                            form.setValue('menuItems', items, { shouldDirty: true });
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Social Links */}
          <Card>
            <CardHeader>
              <CardTitle>Social Media</CardTitle>
              <CardDescription>
                Connect your social media profiles
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SocialLinksForm form={form} />
            </CardContent>
          </Card>

          {/* Theme Customization */}
          <Card>
            <CardHeader>
              <CardTitle>Theme Settings</CardTitle>
              <CardDescription>
                Customize the appearance of your public profile
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeCustomizer form={form} />
            </CardContent>
          </Card>

          {/* NFC / QR Destination */}
          <Card>
            <CardHeader>
              <CardTitle>NFC / QR Destination</CardTitle>
              <CardDescription>
                Choose where tapping your card or scanning your QR code takes people. Defaults to your profile page.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="redirectTarget"
                render={({ field }) => {
                  const options: { value: NonNullable<ProfileFormData['redirectTarget']>; label: string }[] = [
                    { value: 'profile', label: 'Profile Page (default)' },
                  ];
                  if (form.watch('socialLinks.instagram')) options.push({ value: 'instagram', label: 'Instagram' });
                  if (form.watch('socialLinks.youtube')) options.push({ value: 'youtube', label: 'YouTube' });
                  if (form.watch('socialLinks.tiktok')) options.push({ value: 'tiktok', label: 'TikTok' });
                  if (form.watch('socialLinks.linkedin')) options.push({ value: 'linkedin', label: 'LinkedIn' });
                  if (form.watch('documentUrl'))
                    options.push({ value: 'document', label: form.watch('documentLabel') || 'Document (CV / Portfolio)' });
                  if (form.watch('menuPdfUrl'))
                    options.push({ value: 'menu_pdf', label: form.watch('menuPdfLabel') || 'Menu / Services PDF' });

                  return (
                    <FormItem>
                      <FormControl>
                        <Select value={field.value || 'profile'} onValueChange={field.onChange}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {options.map(({ value, label }) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormDescription className="text-xs">
                        Only destinations you&apos;ve filled in above are available here. If a chosen link is later removed, it falls back to your profile page.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex items-center justify-end gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => form.reset()}
              disabled={!isFormChanged || updateProfileMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!isFormChanged || !isFormValid || updateProfileMutation.isPending}
            >
              {updateProfileMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
