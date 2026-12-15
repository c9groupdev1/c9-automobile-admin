'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AdminPart,
  AdminPartStatus,
  PartReviewAction,
  useAdminParts,
  useCreateAdminPart,
  usePartCategories,
  usePartStates,
  useReviewAdminPart,
  useUpdateAdminPart,
} from '@/hooks/useParts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

const STATUS_FILTERS: { key: AdminPartStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending_approval', label: 'Pending Approval' },
  { key: 'published', label: 'Published' },
  { key: 'draft', label: 'Draft' },
  { key: 'changes_requested', label: 'Changes Requested' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'suspended', label: 'Suspended' },
];

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  pending_approval: 'bg-amber-100 text-amber-800',
  published: 'bg-emerald-100 text-emerald-700',
  changes_requested: 'bg-orange-100 text-orange-800',
  rejected: 'bg-red-100 text-red-700',
  suspended: 'bg-purple-100 text-purple-700',
};

const REVIEW_ACTIONS: { value: PartReviewAction; label: string }[] = [
  { value: 'approve', label: 'Approve & Publish' },
  { value: 'request_changes', label: 'Request Changes' },
  { value: 'reject', label: 'Reject' },
  { value: 'suspend', label: 'Suspend' },
  { value: 'remove', label: 'Remove' },
];

interface EditCompatRow {
  make: string;
  model: string;
  year_from: string;
  year_to: string;
  engine: string;
  trim_variant: string;
}

export default function AdminPartsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [c9Filter, setC9Filter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [perPage, setPerPage] = useState('15');
  const [page, setPage] = useState(1);

  const { data: categories = [] } = usePartCategories();
  const { data: states = [] } = usePartStates();

  const {
    data: partsRes,
    isLoading,
    isFetching,
    refetch,
  } = useAdminParts({
    ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
    ...(c9Filter === 'true'
      ? { c9Owned: true }
      : c9Filter === 'false'
      ? { c9Owned: false }
      : {}),
    ...(categoryFilter !== 'all'
      ? { categoryId: parseInt(categoryFilter, 10) }
      : {}),
    ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
    perPage: parseInt(perPage, 10),
    page,
  });

  const createPart = useCreateAdminPart();
  const updatePart = useUpdateAdminPart();
  const reviewPart = useReviewAdminPart();

  const rawPayload = partsRes?.data ?? partsRes;
  const parts: AdminPart[] = Array.isArray(rawPayload?.data)
    ? rawPayload.data
    : Array.isArray(rawPayload)
    ? rawPayload
    : [];
  const currentPage =
    rawPayload?.meta?.current_page ?? rawPayload?.current_page ?? page;
  const lastPage = rawPayload?.meta?.last_page ?? rawPayload?.last_page ?? 1;

  // Review Dialog State
  const [reviewTarget, setReviewTarget] = useState<AdminPart | null>(null);
  const [reviewAction, setReviewAction] = useState<PartReviewAction>('approve');
  const [reviewComments, setReviewComments] = useState('');

  // Create / Edit Dialog State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminPart | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCurrency, setEditCurrency] = useState('NGN');
  const [editCondition, setEditCondition] = useState('new');
  const [editStock, setEditStock] = useState('0');
  const [editStateId, setEditStateId] = useState<string>('');
  const [editLocation, setEditLocation] = useState('');
  const [editCategoryId, setEditCategoryId] = useState<string>('');
  const [editSubcategoryId, setEditSubcategoryId] = useState<string>('');
  const [createPublish, setCreatePublish] = useState(true);
  const [editCompatibilities, setEditCompatibilities] = useState<EditCompatRow[]>([]);

  const selectedEditCategory = useMemo(
    () => categories.find((c) => String(c.id) === editCategoryId),
    [categories, editCategoryId]
  );
  const editSubcategories = useMemo(
    () =>
      selectedEditCategory?.subcategories ||
      selectedEditCategory?.children ||
      [],
    [selectedEditCategory]
  );

  const openReviewModal = (part: AdminPart) => {
    setReviewTarget(part);
    setReviewAction('approve');
    setReviewComments(part.review_comments || '');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    reviewPart.mutate(
      {
        id: reviewTarget.id,
        action: reviewAction,
        comments: reviewComments,
      },
      {
        onSuccess: () => {
          setReviewTarget(null);
          setReviewComments('');
        },
      }
    );
  };

  const openCreateModal = () => {
    setEditTarget(null);
    setEditName('');
    setEditDescription('');
    setEditPrice('');
    setEditCurrency('NGN');
    setEditCondition('new');
    setEditStock('1');
    setEditStateId('');
    setEditLocation('');
    setEditCategoryId(categories[0] ? String(categories[0].id) : '');
    setEditSubcategoryId('');
    setCreatePublish(true);
    setEditCompatibilities([]);
    setIsFormOpen(true);
  };

  const openEditModal = (part: AdminPart) => {
    setEditTarget(part);
    setEditName(part.name || '');
    setEditDescription(part.description || '');
    setEditPrice(String(part.price ?? ''));
    setEditCurrency(part.currency || 'NGN');
    setEditCondition(part.condition || 'new');
    setEditStock(String(part.stock_quantity ?? part.stockQuantity ?? 0));
    setEditStateId(
      String(
        part.state_id ??
          part.stateId ??
          (typeof part.state === 'object' && part.state ? part.state.id : '')
      )
    );
    setEditLocation(part.location || '');
    setEditCategoryId(
      String(part.category_id ?? part.categoryId ?? part.category?.id ?? '')
    );
    setEditSubcategoryId(
      String(
        part.subcategory_id ?? part.subcategoryId ?? part.subcategory?.id ?? ''
      )
    );
    setEditCompatibilities(
      (part.compatibilities || []).map((c) => ({
        make: c.make || '',
        model: c.model || '',
        year_from: c.year_from || c.yearFrom ? String(c.year_from ?? c.yearFrom) : '',
        year_to: c.year_to || c.yearTo ? String(c.year_to ?? c.yearTo) : '',
        engine: c.engine || '',
        trim_variant: c.trim_variant || c.trimVariant || '',
      }))
    );
    setIsFormOpen(true);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const mappedCompatibilities = editCompatibilities
      .filter((c) => c.make.trim())
      .map((c) => ({
        make: c.make.trim(),
        ...(c.model.trim() ? { model: c.model.trim() } : {}),
        ...(c.year_from ? { year_from: parseInt(c.year_from, 10) } : {}),
        ...(c.year_to ? { year_to: parseInt(c.year_to, 10) } : {}),
        ...(c.engine.trim() ? { engine: c.engine.trim() } : {}),
        ...(c.trim_variant.trim()
          ? { trim_variant: c.trim_variant.trim() }
          : {}),
      }));

    if (editTarget) {
      updatePart.mutate(
        {
          id: editTarget.id,
          data: {
            ...(editCategoryId ? { category_id: parseInt(editCategoryId, 10) } : {}),
            ...(editSubcategoryId
              ? { subcategory_id: parseInt(editSubcategoryId, 10) }
              : {}),
            name: editName.trim(),
            description: editDescription.trim(),
            price: Number(editPrice) || 0,
            currency: (editCurrency.trim() || 'NGN').slice(0, 3).toUpperCase(),
            condition: editCondition,
            stock_quantity: parseInt(editStock, 10) || 0,
            ...(editStateId ? { state_id: parseInt(editStateId, 10) } : {}),
            location: editLocation.trim(),
            compatibilities: mappedCompatibilities,
          },
        },
        {
          onSuccess: () => {
            setIsFormOpen(false);
            setEditTarget(null);
          },
        }
      );
      return;
    }

    if (!editCategoryId) return;

    createPart.mutate(
      {
        category_id: parseInt(editCategoryId, 10),
        ...(editSubcategoryId
          ? { subcategory_id: parseInt(editSubcategoryId, 10) }
          : {}),
        name: editName.trim(),
        description: editDescription.trim(),
        price: Number(editPrice) || 0,
        currency: (editCurrency.trim() || 'NGN').slice(0, 3).toUpperCase(),
        condition: editCondition,
        stock_quantity: parseInt(editStock, 10) || 0,
        ...(editStateId ? { state_id: parseInt(editStateId, 10) } : {}),
        ...(editLocation.trim() ? { location: editLocation.trim() } : {}),
        publish: createPublish,
        ...(mappedCompatibilities.length > 0
          ? { compatibilities: mappedCompatibilities }
          : {}),
      },
      {
        onSuccess: () => {
          setIsFormOpen(false);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Parts & Accessories
          </h1>
          <p className="text-sm text-muted-foreground">
            Moderate seller part listings, update product details, and manage stock.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="mr-2 h-4 w-4" />
            Create C9 Part
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filters</CardTitle>
          <CardDescription>
            Filter parts by moderation status, category, ownership, or name.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status Pills */}
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((s) => (
              <Button
                key={s.key}
                type="button"
                size="sm"
                variant={statusFilter === s.key ? 'default' : 'outline'}
                onClick={() => {
                  setStatusFilter(s.key);
                  setPage(1);
                }}
              >
                {s.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchQuery(searchInput);
                setPage(1);
              }}
              className="flex gap-2"
            >
              <Input
                placeholder="Search part name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <Button type="submit" size="icon" variant="secondary">
                <Search className="h-4 w-4" />
              </Button>
            </form>

            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                if (val) {
                  setCategoryFilter(val);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={c9Filter}
              onValueChange={(val) => {
                if (val) {
                  setC9Filter(val);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Ownership" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sellers</SelectItem>
                <SelectItem value="true">C9 Official Only</SelectItem>
                <SelectItem value="false">Third-Party Sellers</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={perPage}
              onValueChange={(val) => {
                if (val) {
                  setPerPage(val);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Per page" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15">15 / page</SelectItem>
                <SelectItem value="30">30 / page</SelectItem>
                <SelectItem value="50">50 / page</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table Card */}
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : parts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-10 w-10 text-muted-foreground mb-2" />
              <p className="font-medium">No parts found</p>
              <p className="text-sm text-muted-foreground">
                Try adjusting your filters or search query.
              </p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Seller</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parts.map((part) => {
                    const status = (part.part_status ||
                      part.status ||
                      'draft') as string;
                    const stock = part.stock_quantity ?? part.stockQuantity ?? 0;
                    const c9Owned = Boolean(part.c9_owned ?? part.c9Owned);
                    const seller = part.seller || part.user;
                    const sellerName =
                      seller?.business_name ||
                      seller?.name ||
                      (c9Owned ? 'C9 Official' : '—');
                    const imagesList = part.images?.length
                      ? part.images
                      : part.media ?? [];
                    const primaryImg =
                      imagesList.find((img) => img.isPrimary || img.is_primary) ||
                      imagesList[0];
                    const thumb =
                      part.primaryImage?.url ||
                      part.primaryImage?.full_url ||
                      part.primaryImage?.path ||
                      primaryImg?.url ||
                      primaryImg?.full_url ||
                      primaryImg?.path;

                    return (
                      <TableRow key={part.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={part.name}
                                className="h-10 w-10 rounded-md object-cover border"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center">
                                <Package className="h-4 w-4 text-slate-400" />
                              </div>
                            )}
                            <div>
                              <Link
                                href={`/admin/parts/${part.id}`}
                                className="font-medium flex items-center gap-1.5 hover:text-[#003399] hover:underline"
                              >
                                {part.name}
                                {c9Owned && (
                                  <Badge
                                    variant="secondary"
                                    className="bg-blue-50 text-blue-700 text-[10px]"
                                  >
                                    C9
                                  </Badge>
                                )}
                              </Link>
                              <div className="text-xs text-muted-foreground capitalize">
                                {part.condition}
                                {part.location ? ` · ${part.location}` : ''}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {part.category?.name || '—'}
                          </div>
                          {part.subcategory?.name && (
                            <div className="text-xs text-muted-foreground">
                              {part.subcategory.name}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">{sellerName}</TableCell>
                        <TableCell className="font-medium">
                          {part.currency || 'NGN'}{' '}
                          {Number(part.price || 0).toLocaleString()}
                        </TableCell>
                        <TableCell>{stock}</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              STATUS_STYLES[status] ||
                              'bg-slate-100 text-slate-700'
                            }
                            variant="secondary"
                          >
                            {status.replace(/_/g, ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Link href={`/admin/parts/${part.id}`}>
                            <Button size="sm" variant="outline">
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              View
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(part)}
                          >
                            <Edit3 className="h-3.5 w-3.5 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => openReviewModal(part)}
                          >
                            <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between pt-4">
                <p className="text-xs text-muted-foreground">
                  Page {currentPage} of {lastPage}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage >= lastPage}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Review / Moderate Dialog */}
      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => !open && setReviewTarget(null)}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-2xl p-6 max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle className="text-lg">Review Part Listing</DialogTitle>
            <DialogDescription>
              Inspect listing details and choose a moderation action.
            </DialogDescription>
          </DialogHeader>

          {reviewTarget && (
            <div className="rounded-lg border bg-slate-50/70 p-4 space-y-3 min-w-0">
              <div className="flex flex-col gap-3 min-w-0">
                {(() => {
                  const reviewImages = reviewTarget.images?.length
                    ? reviewTarget.images
                    : reviewTarget.media ?? [];
                  return reviewImages.length > 0 ? (
                    <div className="flex gap-2 w-full min-w-0 overflow-x-auto pb-1">
                      {reviewImages.map((m) => {
                        const src = m.url || m.full_url || m.path;
                        if (!src) return null;
                        return (
                          <img
                            key={m.id}
                            src={src}
                            alt={reviewTarget.name}
                            className="h-20 w-20 rounded-md object-cover border bg-white shrink-0"
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-20 w-20 rounded-md bg-slate-200/70 flex items-center justify-center shrink-0">
                      <Package className="h-6 w-6 text-slate-400" />
                    </div>
                  );
                })()}

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-base text-slate-900">
                      {reviewTarget.name}
                    </h3>
                    <Badge
                      variant="secondary"
                      className={
                        STATUS_STYLES[
                          (reviewTarget.part_status ||
                            reviewTarget.status ||
                            'draft') as string
                        ] || 'bg-slate-100 text-slate-700'
                      }
                    >
                      {(
                        reviewTarget.part_status ||
                        reviewTarget.status ||
                        'draft'
                      ).replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-blue-700">
                    {reviewTarget.currency || 'NGN'}{' '}
                    {Number(reviewTarget.price || 0).toLocaleString()}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="capitalize">
                      Condition: {reviewTarget.condition}
                    </span>
                    <span>
                      Stock:{' '}
                      {reviewTarget.stock_quantity ??
                        reviewTarget.stockQuantity ??
                        0}
                    </span>
                    <span>
                      Category: {reviewTarget.category?.name || '—'}
                      {reviewTarget.subcategory?.name
                        ? ` › ${reviewTarget.subcategory.name}`
                        : ''}
                    </span>
                    {reviewTarget.location && (
                      <span>Location: {reviewTarget.location}</span>
                    )}
                  </div>
                </div>
              </div>

              {reviewTarget.description && (
                <p className="text-xs text-slate-700 leading-relaxed border-t pt-2.5">
                  {reviewTarget.description}
                </p>
              )}

              {reviewTarget.compatibilities &&
                reviewTarget.compatibilities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t pt-2.5">
                    {reviewTarget.compatibilities.map((c, idx) => (
                      <Badge
                        key={c.id ?? idx}
                        variant="outline"
                        className="text-xs bg-white"
                      >
                        {[
                          c.make,
                          c.model,
                          c.year_from || c.yearFrom
                            ? `${c.year_from ?? c.yearFrom}${
                                c.year_to || c.yearTo
                                  ? `–${c.year_to ?? c.yearTo}`
                                  : '+'
                              }`
                            : '',
                          c.engine,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Badge>
                    ))}
                  </div>
                )}
            </div>
          )}

          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div className="space-y-2">
              <Label>Moderation Action</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {REVIEW_ACTIONS.map((a) => {
                  const active = reviewAction === a.value;
                  return (
                    <Button
                      key={a.value}
                      type="button"
                      variant={active ? 'default' : 'outline'}
                      className="justify-start h-10"
                      onClick={() => setReviewAction(a.value)}
                    >
                      {a.label}
                    </Button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Comments / Reason (optional)</Label>
              <Textarea
                rows={4}
                placeholder="e.g. Please upload clearer packaging photos."
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReviewTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={reviewPart.isPending}>
                {reviewPart.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                )}
                Submit Review
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Part Dialog */}
      <Dialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsFormOpen(false);
            setEditTarget(null);
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-3xl p-6 max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle>
              {editTarget ? 'Edit Part Product' : 'Create C9-Owned Part Product'}
            </DialogTitle>
            <DialogDescription>
              {editTarget
                ? 'Update listing details, stock, and vehicle compatibilities.'
                : 'Create a new C9-owned part product in the catalog.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitForm} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={editCategoryId}
                  onValueChange={(v) => {
                    if (v) {
                      setEditCategoryId(v);
                      setEditSubcategoryId('');
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Subcategory</Label>
                <Select
                  value={editSubcategoryId}
                  onValueChange={(v) => v && setEditSubcategoryId(v)}
                  disabled={editSubcategories.length === 0}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Optional subcategory" />
                  </SelectTrigger>
                  <SelectContent>
                    {editSubcategories.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Product Name</Label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                required={!editTarget}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Price</Label>
                <Input
                  type="number"
                  min={0}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  required={!editTarget}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Input
                  maxLength={3}
                  value={editCurrency}
                  onChange={(e) => setEditCurrency(e.target.value.toUpperCase())}
                  placeholder="NGN"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Stock Quantity</Label>
                <Input
                  type="number"
                  min={0}
                  value={editStock}
                  onChange={(e) => setEditStock(e.target.value)}
                  required={!editTarget}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Condition</Label>
                <Select
                  value={editCondition}
                  onValueChange={(v) => v && setEditCondition(v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="used">Used</SelectItem>
                    <SelectItem value="refurbished">Refurbished</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>State (optional)</Label>
                <Select
                  value={editStateId}
                  onValueChange={(v) => setEditStateId(v || '')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    {states.map((st) => (
                      <SelectItem key={st.id} value={String(st.id)}>
                        {st.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Location (optional)</Label>
                <Input
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  maxLength={255}
                />
              </div>
            </div>

            {!editTarget && (
              <div className="flex items-center justify-between rounded-lg border p-3 bg-slate-50/70">
                <div>
                  <Label className="text-sm">Publish Immediately</Label>
                  <p className="text-xs text-muted-foreground">
                    Make this C9-owned part immediately visible in the marketplace.
                  </p>
                </div>
                <Switch
                  checked={createPublish}
                  onCheckedChange={setCreatePublish}
                />
              </div>
            )}

            {/* Compatibilities */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Vehicle Compatibilities</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setEditCompatibilities((prev) => [
                      ...prev,
                      {
                        make: '',
                        model: '',
                        year_from: '',
                        year_to: '',
                        engine: '',
                        trim_variant: '',
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Row
                </Button>
              </div>
              {editCompatibilities.map((row, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 sm:grid-cols-7 items-center border rounded-md p-2"
                >
                  <Input
                    placeholder="Make*"
                    value={row.make}
                    onChange={(e) =>
                      setEditCompatibilities((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, make: e.target.value } : r
                        )
                      )
                    }
                  />
                  <Input
                    placeholder="Model"
                    value={row.model}
                    onChange={(e) =>
                      setEditCompatibilities((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, model: e.target.value } : r
                        )
                      )
                    }
                  />
                  <Input
                    placeholder="From"
                    value={row.year_from}
                    onChange={(e) =>
                      setEditCompatibilities((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, year_from: e.target.value } : r
                        )
                      )
                    }
                  />
                  <Input
                    placeholder="To"
                    value={row.year_to}
                    onChange={(e) =>
                      setEditCompatibilities((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, year_to: e.target.value } : r
                        )
                      )
                    }
                  />
                  <Input
                    placeholder="Engine"
                    value={row.engine}
                    onChange={(e) =>
                      setEditCompatibilities((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, engine: e.target.value } : r
                        )
                      )
                    }
                  />
                  <Input
                    placeholder="Trim"
                    value={row.trim_variant}
                    onChange={(e) =>
                      setEditCompatibilities((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, trim_variant: e.target.value } : r
                        )
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      setEditCompatibilities((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsFormOpen(false);
                  setEditTarget(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createPart.isPending || updatePart.isPending}
              >
                {(createPart.isPending || updatePart.isPending) && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                {editTarget ? 'Save Changes' : 'Create Part'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
