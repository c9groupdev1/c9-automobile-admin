import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from 'sonner';

export type AdminPartStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'rejected'
  | 'changes_requested'
  | 'suspended';

export type PartReviewAction =
  | 'approve'
  | 'reject'
  | 'request_changes'
  | 'suspend'
  | 'remove';

export interface PartSubcategory {
  id: number;
  name: string;
  slug?: string;
}

export interface PartCategory {
  id: number;
  name: string;
  slug?: string;
  subcategories?: PartSubcategory[];
  children?: PartSubcategory[];
}

export interface PartCompatibility {
  id?: number | string;
  make: string;
  model?: string | null;
  year_from?: number | null;
  yearFrom?: number | null;
  year_to?: number | null;
  yearTo?: number | null;
  engine?: string | null;
  trim_variant?: string | null;
  trimVariant?: string | null;
}

export interface AdminPart {
  id: string;
  slug?: string | null;
  name: string;
  description?: string | null;
  price: number | string;
  currency?: string;
  condition: string;
  stock_quantity?: number;
  stockQuantity?: number;
  part_status?: AdminPartStatus | string;
  status?: AdminPartStatus | string;
  c9_owned?: boolean;
  c9Owned?: boolean;
  category_id?: number | null;
  categoryId?: number | null;
  subcategory_id?: number | null;
  subcategoryId?: number | null;
  category?: { id: number; name: string } | null;
  subcategory?: { id: number; name: string } | null;
  state_id?: number | null;
  stateId?: number | null;
  state?: string | { id: number; name: string } | null;
  location?: string | null;
  media?: Array<{ id: number; url?: string; path?: string; full_url?: string }>;
  compatibilities?: PartCompatibility[];
  seller?: {
    id: string;
    name?: string;
    business_name?: string;
    email?: string;
  } | null;
  user?: {
    id: string;
    name?: string;
    business_name?: string;
    email?: string;
  } | null;
  review_comments?: string | null;
  created_at?: string;
  createdAt?: string;
}

export interface AdminPartsParams {
  status?: string;
  c9Owned?: boolean;
  categoryId?: number;
  search?: string;
  perPage?: number;
  page?: number;
}

export interface UpdateAdminPartPayload {
  id: string;
  data: {
    category_id?: number;
    subcategory_id?: number | null;
    name?: string;
    description?: string;
    price?: number;
    currency?: string;
    condition?: string;
    stock_quantity?: number;
    state_id?: number | null;
    location?: string;
    compatibilities?: Array<{
      make: string;
      model?: string;
      year_from?: number;
      year_to?: number;
      engine?: string;
      trim_variant?: string;
    }>;
  };
}

export interface ReviewAdminPartPayload {
  id: string;
  action: PartReviewAction;
  comments?: string;
}

export function useAdminParts(params: AdminPartsParams = {}) {
  return useQuery({
    queryKey: ['admin-parts', params],
    queryFn: async () => {
      const response = await api.get('/admin/parts', { params });
      return response.data;
    },
  });
}

export function usePartCategories() {
  return useQuery<PartCategory[]>({
    queryKey: ['part-categories'],
    queryFn: async () => {
      const response = await api.get('/parts/categories');
      return response.data?.data ?? response.data ?? [];
    },
    staleTime: 1000 * 60 * 30,
  });
}

export function useUpdateAdminPart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: UpdateAdminPartPayload) => {
      const response = await api.put(`/admin/parts/${id}`, data);
      return response.data;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-parts'] });
      toast.success('Part Updated', {
        description: res?.message || 'Part product details have been updated.',
      });
    },
    onError: (error: unknown) => {
      const apiMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message;
      toast.error('Update Failed', {
        description: apiMessage || 'Failed to update part product.',
      });
    },
  });
}

export function useReviewAdminPart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, action, comments }: ReviewAdminPartPayload) => {
      const response = await api.post(`/admin/parts/${id}/review`, {
        action,
        ...(comments?.trim() ? { comments: comments.trim() } : {}),
      });
      return response.data;
    },
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-parts'] });
      toast.success('Review Submitted', {
        description:
          res?.message || `Part listing action "${variables.action}" applied.`,
      });
    },
    onError: (error: unknown) => {
      const apiMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message;
      toast.error('Review Failed', {
        description: apiMessage || 'Failed to moderate part listing.',
      });
    },
  });
}
