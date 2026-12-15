'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  PartReviewAction,
  useAdminPart,
  useReviewAdminPart,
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ImagePreviewDialog } from '@/components/ui/image-preview-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Maximize2,
  Package,
  PauseCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  XCircle,
} from 'lucide-react';

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  pending_approval: 'bg-amber-100 text-amber-800',
  changes_requested: 'bg-orange-100 text-orange-800',
  published: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  suspended: 'bg-rose-100 text-rose-800',
};

const REVIEW_ACTIONS: {
  action: PartReviewAction;
  label: string;
  icon: typeof CheckCircle2;
  variant: 'default' | 'outline' | 'destructive';
}[] = [
  {
    action: 'approve',
    label: 'Approve & Publish',
    icon: CheckCircle2,
    variant: 'default',
  },
  {
    action: 'request_changes',
    label: 'Request Changes',
    icon: RotateCcw,
    variant: 'outline',
  },
  {
    action: 'reject',
    label: 'Reject',
    icon: XCircle,
    variant: 'destructive',
  },
  {
    action: 'suspend',
    label: 'Suspend',
    icon: PauseCircle,
    variant: 'outline',
  },
  {
    action: 'remove',
    label: 'Remove',
    icon: Trash2,
    variant: 'destructive',
  },
];

export default function AdminPartDetailPage() {
  const params = useParams<{ id: string }>();
  const partId = params?.id;

  const { data: part, isLoading, isError, refetch } = useAdminPart(partId);
  const reviewPart = useReviewAdminPart();
  const [reviewComments, setReviewComments] = useState('');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const images = useMemo(() => {
    if (!part) return [];
    const list = part.images?.length ? part.images : part.media ?? [];
    return list
      .map((img) => ({
        id: img.id,
        url: img.url || img.full_url || img.path || '',
        isPrimary: Boolean(img.isPrimary || img.is_primary),
      }))
      .filter((img) => Boolean(img.url));
  }, [part]);

  const activeIndex = useMemo(() => {
    if (images.length === 0) return 0;
    if (selectedIndex !== null && selectedIndex < images.length) {
      return selectedIndex;
    }
    const primaryIdx = images.findIndex((img) => img.isPrimary);
    return primaryIdx >= 0 ? primaryIdx : 0;
  }, [images, selectedIndex]);

  const activeImage = images[activeIndex] ?? null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !part) {
    return (
      <div className="space-y-4 max-w-6xl">
        <Link href="/admin/parts">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Parts
          </Button>
        </Link>
        <Card>
          <CardContent className="py-16 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              Could not load part details.
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const status = (part.part_status || part.status || 'draft') as string;
  const stock = part.stock_quantity ?? part.stockQuantity ?? 0;
  const inStock = part.inStock ?? stock > 0;
  const c9Owned = Boolean(part.isC9Owned ?? part.c9_owned ?? part.c9Owned);
  const seller = part.seller || part.user;
  const sellerName =
    seller?.business_name || seller?.name || (c9Owned ? 'C9 Official' : '—');
  const sellerPhone = part.seller?.phoneNumber || part.seller?.phone;
  const stateName =
    typeof part.state === 'string' ? part.state : part.state?.name;
  const locationLabel = [part.location, stateName].filter(Boolean).join(', ');
  const createdAt = part.createdAt || part.created_at;
  const updatedAt = part.updatedAt || part.updated_at;
  const comments = part.reviewComments || part.review_comments;
  const listingId = part.listingId || part.listing_id;

  const handlePrevImage = () => {
    if (images.length <= 1) return;
    setSelectedIndex((activeIndex - 1 + images.length) % images.length);
  };

  const handleNextImage = () => {
    if (images.length <= 1) return;
    setSelectedIndex((activeIndex + 1) % images.length);
  };

  const handleReview = (action: PartReviewAction) => {
    reviewPart.mutate(
      {
        id: part.id,
        action,
        comments: reviewComments.trim() || undefined,
      },
      {
        onSuccess: () => {
          setReviewComments('');
        },
      }
    );
  };

  return (
    <div className="space-y-6 max-w-6xl pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/parts">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                Back
              </Button>
            </Link>
            <Badge
              variant="secondary"
              className={STATUS_STYLES[status] || 'bg-slate-100 text-slate-700'}
            >
              {status.replace(/_/g, ' ')}
            </Badge>
            {c9Owned && (
              <Badge className="bg-blue-50 text-blue-700" variant="secondary">
                C9 Official
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {part.name}
          </h1>
          <p className="text-xs text-muted-foreground font-mono">
            ID: {part.id}
            {part.slug ? ` · /${part.slug}` : ''}
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <div className="text-2xl font-bold text-[#003399]">
            {part.currency || 'NGN'} {Number(part.price || 0).toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {part.availability || (inStock ? 'In Stock' : 'Out of Stock')} ·{' '}
            {stock} in stock
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Images Viewer */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Images</CardTitle>
                <CardDescription>
                  {images.length > 0
                    ? `${images.length} image${images.length > 1 ? 's' : ''} · Click image to inspect`
                    : 'No images uploaded'}
                </CardDescription>
              </div>
              {activeImage && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewOpen(true)}
                >
                  <Maximize2 className="h-3.5 w-3.5 mr-1.5" />
                  Fullscreen
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {activeImage ? (
                <>
                  <div className="relative group aspect-[16/10] w-full rounded-lg overflow-hidden border bg-slate-100">
                    <img
                      src={activeImage.url}
                      alt={`${part.name} - photo ${activeIndex + 1}`}
                      onClick={() => setPreviewOpen(true)}
                      className="h-full w-full object-contain cursor-zoom-in"
                    />
                    {activeImage.isPrimary && (
                      <span className="absolute top-2.5 left-2.5 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white">
                        Primary
                      </span>
                    )}
                    <span className="absolute top-2.5 right-2.5 rounded bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">
                      {activeIndex + 1} / {images.length}
                    </span>

                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevImage}
                          aria-label="Previous image"
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextImage}
                          aria-label="Next image"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {images.map((img, idx) => {
                        const isSelected = idx === activeIndex;
                        return (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => setSelectedIndex(idx)}
                            className={cn(
                              'relative h-16 w-16 shrink-0 rounded-md overflow-hidden border-2 transition-all cursor-pointer',
                              isSelected
                                ? 'border-[#003399]'
                                : 'border-slate-200 opacity-70 hover:opacity-100'
                            )}
                          >
                            <img
                              src={img.url}
                              alt={`${part.name} thumbnail ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            {img.isPrimary && (
                              <span className="absolute bottom-0.5 left-0.5 rounded bg-black/75 px-1 text-[9px] text-white">
                                Primary
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 rounded-lg border border-dashed text-muted-foreground gap-2">
                  <Package className="h-8 w-8 text-slate-300" />
                  <span className="text-sm">No images uploaded</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Product Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Product Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Description
                </h4>
                <p className="text-sm text-slate-700 whitespace-pre-line">
                  {part.description || 'No description provided.'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t text-sm">
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Category
                  </span>
                  <span className="font-medium">
                    {part.category?.name || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Subcategory
                  </span>
                  <span className="font-medium">
                    {part.subcategory?.name || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Condition
                  </span>
                  <span className="font-medium capitalize">
                    {part.condition || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Location
                  </span>
                  <span className="font-medium flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    {locationLabel || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Created
                  </span>
                  <span className="font-medium">
                    {createdAt
                      ? new Date(createdAt).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">
                    Updated
                  </span>
                  <span className="font-medium">
                    {updatedAt
                      ? new Date(updatedAt).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
              </div>

              {listingId && (
                <div className="pt-2 border-t text-xs text-muted-foreground">
                  Listing ID: <span className="font-mono">{listingId}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Compatibilities */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Vehicle Compatibilities</CardTitle>
              <CardDescription>
                Vehicles that this part fits.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {part.compatibilities && part.compatibilities.length > 0 ? (
                <div className="divide-y rounded-lg border">
                  {part.compatibilities.map((c, idx) => {
                    const yearFrom = c.yearFrom ?? c.year_from;
                    const yearTo = c.yearTo ?? c.year_to;
                    const trim = c.trimVariant ?? c.trim_variant;
                    return (
                      <div
                        key={c.id ?? idx}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
                      >
                        <div className="font-medium flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                          {c.make} {c.model || ''}
                          {trim ? ` (${trim})` : ''}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {[
                            yearFrom || yearTo
                              ? `${yearFrom || '?'} - ${yearTo || '?'}`
                              : null,
                            c.engine,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'All years'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No vehicle compatibilities specified.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6 lg:sticky lg:top-6">
          {/* Seller Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Store className="h-4 w-4 text-muted-foreground" />
                Seller Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 border">
                  {part.seller?.avatar && (
                    <AvatarImage src={part.seller.avatar} alt={sellerName} />
                  )}
                  <AvatarFallback className="bg-slate-100 text-slate-700 font-semibold text-xs">
                    {sellerName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium truncate">{sellerName}</span>
                    {part.seller?.hasVerifiedBadge && (
                      <BadgeCheck
                        className="h-4 w-4 text-[#003399] shrink-0"
                        aria-label="Verified seller"
                      />
                    )}
                  </div>
                  {seller?.email && (
                    <span className="text-xs text-muted-foreground block truncate">
                      {seller.email}
                    </span>
                  )}
                </div>
              </div>

              {sellerPhone && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                  <Phone className="h-3.5 w-3.5" />
                  <span>{sellerPhone}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Moderation / Review */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                Moderation
              </CardTitle>
              <CardDescription>
                Approve, reject, request changes, or suspend this listing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {comments && (
                <div className="rounded-lg border bg-amber-50/70 p-3 text-xs text-amber-900">
                  <span className="font-semibold block mb-0.5">
                    Previous Review Notes:
                  </span>
                  {comments}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="reviewComments">Review Comments</Label>
                <Textarea
                  id="reviewComments"
                  placeholder="Optional notes for the seller..."
                  value={reviewComments}
                  onChange={(e) => setReviewComments(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 gap-2">
                {REVIEW_ACTIONS.map(({ action, label, icon: Icon, variant }) => (
                  <Button
                    key={action}
                    type="button"
                    variant={variant}
                    disabled={reviewPart.isPending}
                    onClick={() => handleReview(action)}
                    className="justify-start"
                  >
                    {reviewPart.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Icon className="h-4 w-4 mr-2" />
                    )}
                    {label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Fullscreen Image Viewer */}
      <ImagePreviewDialog
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        imageUrl={activeImage?.url || ''}
        title={`${part.name} (${activeIndex + 1} / ${images.length})`}
      />
    </div>
  );
}
