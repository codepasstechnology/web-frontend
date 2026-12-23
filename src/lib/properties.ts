import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { useAuth } from "./auth";
import { bboxParam, type Bbox } from "./mapGeo";
import { mapListingAgency, type ApiListingAgency, type ListingAgency } from "./listingAgency";

export type PropertyIntent = "rent" | "bnb" | "sale";
export type PropertyType =
  "apartment" | "house" | "townhouse" | "studio" | "bedsitter" | "commercial" | "office";
export type PropertyStatus =
  "pending" | "available" | "taken" | "occupied" | "closed" | "suspended";
export type BnbAvailability = "available" | "occupied" | "closed";
export type PricePeriod = "month" | "night" | "total";

/** One unit type in a building, e.g. "2 bedroom, KES 45,000, 6 of 20 available". */
export interface PropertyUnit {
  id?: string;
  name: string;
  bedrooms: number;
  bathrooms: number;
  price: number;
  totalUnits: number;
  availableUnits: number;
}

interface ApiPropertyUnit {
  id: string;
  name: string;
  bedrooms: number;
  bathrooms: number;
  price: number;
  total_units: number;
  available_units: number;
}

function mapUnit(u: ApiPropertyUnit): PropertyUnit {
  return {
    id: u.id,
    name: u.name,
    bedrooms: u.bedrooms ?? 0,
    bathrooms: u.bathrooms ?? 0,
    price: u.price,
    totalUnits: u.total_units,
    availableUnits: u.available_units,
  };
}

export interface Property {
  id: string;
  reference: string;
  title: string;
  description: string;
  county: string;
  area: string;
  intent: PropertyIntent;
  type: PropertyType;
  price: number;
  pricePeriod: PricePeriod;
  status: PropertyStatus;
  minNights: number | null;
  cleaningFee: number | null;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  amenities: string[];
  postedBy: "owner" | "broker";
  agent: { name: string; phone: string; agency: string };
  position: [number, number];
  photos: string[];
  videoUrl?: string | null;
  featured: boolean;
  svAvailable?: boolean | null;
  agency?: ListingAgency | null;
  units?: PropertyUnit[];
  /** Distinct bedroom counts across the unit types; only the map feed sends it. */
  unitBedrooms?: number[];
  project?: string | null;
}

export interface MyProperty {
  id: string;
  reference: string;
  title: string;
  county: string;
  area: string;
  intent: PropertyIntent;
  type: PropertyType;
  price: number;
  pricePeriod: PricePeriod;
  status: PropertyStatus;
  postingPaymentStatus: "not_required" | "pending" | "paid";
  views: number;
  createdAt: string;
  coverPhotoUrl: string | null;
  /** Hidden from the site and not using one of the plan's live listing slots. */
  paused?: boolean;
  agentName?: string | null;
  publishAt?: string | null;
}

export interface MyPropertyDetail extends MyProperty {
  assignedAgentId: string | null;
  projectId: string | null;
  units: PropertyUnit[];
  description: string;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  amenities: string[];
  minNights: number | null;
  cleaningFee: number | null;
  postedBy: "owner" | "broker";
  agent: { name: string; phone: string; agency: string };
  position: [number, number];
  postingFeeAmount: number;
  /** Cover first. */
  photos: string[];
  photoItems: { id: string; url: string }[];
  video: { id: string; url: string } | null;
}

export interface ApiProperty {
  id: string;
  reference_number: string;
  title: string;
  description: string;
  county: string;
  area: string;
  intent: PropertyIntent;
  type: PropertyType;
  price: number;
  price_period: PricePeriod;
  status: PropertyStatus;
  min_nights: number | null;
  cleaning_fee: number | null;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  amenities: string[];
  posted_by: "owner" | "broker";
  agent_name: string;
  agent_phone: string;
  agent_agency: string;
  latitude: number;
  longitude: number;
  photos: string[];
  video_url?: string | null;
  featured: boolean;
  sv_available?: boolean | null;
  agency?: ApiListingAgency | null;
  units?: ApiPropertyUnit[];
  unit_bedrooms?: number[];
  project?: string | null;
}

interface ApiMyProperty {
  id: string;
  reference_number: string;
  title: string;
  county: string;
  area: string;
  intent: PropertyIntent;
  type: PropertyType;
  price: number;
  price_period: PricePeriod;
  status: PropertyStatus;
  posting_payment_status: "not_required" | "pending" | "paid";
  views: number;
  created_at: string;
  cover_photo_url: string | null;
  paused?: boolean;
  agent_name?: string | null;
  publish_at?: string | null;
}

interface ApiMyPropertyDetail extends ApiMyProperty {
  assigned_agent_id?: string | null;
  project_id?: string | null;
  units?: ApiPropertyUnit[];
  description: string;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  amenities: string[];
  min_nights: number | null;
  cleaning_fee: number | null;
  posted_by: "owner" | "broker";
  agent_name: string;
  agent_phone: string;
  agent_agency: string;
  latitude: number;
  longitude: number;
  posting_fee_amount: number;
  photos: { id: string; url: string; is_cover: boolean }[];
  video?: { id: string; url: string } | null;
}

export interface PropertyFilters {
  intent?: PropertyIntent | "all";
  type?: PropertyType | "all";
  county?: string;
  bedrooms?: number;
  minPrice?: number;
  maxPrice?: number;
}

export const INTENT_LABELS: Record<PropertyIntent, string> = {
  rent: "For rent",
  bnb: "BnB",
  sale: "For sale",
};

export const TYPE_LABELS: Record<PropertyType, string> = {
  apartment: "Apartment",
  house: "House",
  townhouse: "Townhouse",
  studio: "Studio",
  bedsitter: "Bedsitter",
  commercial: "Commercial",
  office: "Office",
};

export type Beds = "all" | "0" | "1" | "2" | "3";

export const BEDS_OPTIONS: { value: Beds; label: string }[] = [
  { value: "all", label: "Any" },
  { value: "0", label: "Bedsitter / studio" },
  { value: "1", label: "1 bedroom" },
  { value: "2", label: "2 bedrooms" },
  { value: "3", label: "3 or more" },
];

/** A building matches when any of its unit types does. */
export function matchesBeds(p: Property, beds: Beds): boolean {
  if (beds === "all") return true;
  // Commercial space is also stored with 0 bedrooms.
  if (beds === "0" && (p.type === "commercial" || p.type === "office")) return false;
  const counts = p.unitBedrooms?.length ? p.unitBedrooms : [p.bedrooms];
  return counts.some((n) => (beds === "3" ? n >= 3 : n === Number(beds)));
}

/** "KES 75,000 / month", "KES 4,500 / night", "KES 8,500,000". */
export function formatPrice(price: number, period: PricePeriod): string {
  const amount = `KES ${price.toLocaleString()}`;

  return period === "total" ? amount : `${amount} / ${period}`;
}

// Fields are re-checked here because a partial or malformed response would
// otherwise crash the panels (e.g. price.toLocaleString on undefined).
export function mapApiProperty(p: ApiProperty): Property {
  return {
    id: p.id,
    reference: p.reference_number ?? "",
    title: p.title ?? "",
    description: p.description ?? "",
    county: p.county ?? "",
    area: p.area ?? "",
    intent: p.intent,
    type: p.type,
    price: Number(p.price) || 0,
    pricePeriod: p.price_period,
    status: p.status,
    minNights: p.min_nights,
    cleaningFee: p.cleaning_fee,
    bedrooms: p.bedrooms ?? 0,
    bathrooms: p.bathrooms ?? 0,
    furnished: p.furnished ?? false,
    amenities: Array.isArray(p.amenities) ? p.amenities : [],
    postedBy: p.posted_by,
    agent: {
      name: p.agent_name || "—",
      phone: p.agent_phone || "—",
      agency: p.agent_agency || "",
    },
    position: [Number(p.latitude), Number(p.longitude)],
    photos: Array.isArray(p.photos) ? p.photos : [],
    videoUrl: p.video_url ?? null,
    featured: p.featured ?? false,
    svAvailable: p.sv_available ?? null,
    agency: mapListingAgency(p.agency),
    units: (p.units ?? []).map(mapUnit),
    unitBedrooms: p.unit_bedrooms ?? [],
    project: p.project ?? null,
  };
}

function mapApiMyProperty(p: ApiMyProperty): MyProperty {
  return {
    id: p.id,
    reference: p.reference_number,
    title: p.title,
    county: p.county ?? "",
    area: p.area ?? "",
    intent: p.intent,
    type: p.type,
    price: p.price,
    pricePeriod: p.price_period,
    status: p.status,
    postingPaymentStatus: p.posting_payment_status,
    views: p.views ?? 0,
    createdAt: p.created_at,
    coverPhotoUrl: p.cover_photo_url,
    paused: p.paused ?? false,
    agentName: p.agent_name ?? null,
    publishAt: p.publish_at ?? null,
  };
}

function mapApiMyPropertyDetail(p: ApiMyPropertyDetail): MyPropertyDetail {
  return {
    ...mapApiMyProperty(p),
    assignedAgentId: p.assigned_agent_id ?? null,
    projectId: p.project_id ?? null,
    units: (p.units ?? []).map(mapUnit),
    description: p.description ?? "",
    bedrooms: p.bedrooms ?? 0,
    bathrooms: p.bathrooms ?? 0,
    furnished: p.furnished ?? false,
    amenities: p.amenities ?? [],
    minNights: p.min_nights,
    cleaningFee: p.cleaning_fee,
    postedBy: p.posted_by,
    agent: { name: p.agent_name ?? "", phone: p.agent_phone ?? "", agency: p.agent_agency ?? "" },
    position: [Number(p.latitude), Number(p.longitude)],
    postingFeeAmount: p.posting_fee_amount ?? 0,
    photos: [...(p.photos ?? [])]
      .sort((a, b) => Number(b.is_cover) - Number(a.is_cover))
      .map((photo) => photo.url),
    photoItems: [...(p.photos ?? [])]
      .sort((a, b) => Number(b.is_cover) - Number(a.is_cover))
      .map((photo) => ({ id: photo.id, url: photo.url })),
    video: p.video ?? null,
  };
}

function toQuery(filters: PropertyFilters, bbox: Bbox | null = null): string {
  const params = new URLSearchParams();
  if (bbox) params.set("bbox", bboxParam(bbox));
  if (filters.intent && filters.intent !== "all") params.set("intent", filters.intent);
  if (filters.type && filters.type !== "all") params.set("type", filters.type);
  if (filters.county && filters.county !== "All") params.set("county", filters.county);
  if (filters.bedrooms) params.set("bedrooms", String(filters.bedrooms));
  if (filters.minPrice) params.set("min_price", String(filters.minPrice));
  if (filters.maxPrice) params.set("max_price", String(filters.maxPrice));

  const q = params.toString();
  return q ? `?${q}` : "";
}

export function usePublicProperties(
  filters: PropertyFilters = {},
  bbox: Bbox | null = null,
  mapOnly = false,
) {
  return useQuery({
    queryKey: ["properties", filters, bbox, mapOnly],
    enabled: !mapOnly || bbox !== null,
    queryFn: async ({ signal }) => {
      const page = await api.get<{ data: ApiProperty[] }>(
        `/properties${toQuery(filters, bbox)}${mapOnly ? "&map=1" : ""}`,
        signal,
      );
      return page.data.map(mapApiProperty);
    },
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

/**
 * Resolves a single property by id. The public feed is paginated and filtered,
 * so a shared /rentals?property=<id> link can name a listing that is not in the
 * loaded page.
 */
export function useProperty(id: string | undefined) {
  return useQuery({
    queryKey: ["property", id],
    queryFn: async ({ signal }) =>
      mapApiProperty(await api.get<ApiProperty>(`/properties/${id}`, signal)),
    enabled: !!id,
    staleTime: 60_000,
  });
}

export function useMyProperties() {
  return useQuery({
    queryKey: ["my-properties"],
    queryFn: async () => (await api.get<ApiMyProperty[]>("/user/properties")).map(mapApiMyProperty),
  });
}

/** Live land listings and properties share the plan's listing limit; paused ones don't count. */
export function useUsedListings(): number {
  const { user } = useAuth();
  const { data: properties = [] } = useMyProperties();
  return [...(user?.listings ?? []), ...properties].filter((l) => !l.paused).length;
}

/**
 * The owner's own view of one property. Keyed under "my-properties" so the
 * mutations below refresh it along with the list.
 */
export function useMyProperty(id: string | undefined) {
  return useQuery({
    queryKey: ["my-properties", id],
    queryFn: async () =>
      mapApiMyPropertyDetail(await api.get<ApiMyPropertyDetail>(`/user/properties/${id}`)),
    enabled: !!id,
  });
}

/**
 * The API takes multipart because of the photo uploads, so the payload is
 * assembled as FormData rather than JSON.
 */
export interface PropertyDraft {
  title: string;
  county: string;
  area?: string;
  description?: string;
  intent: PropertyIntent;
  type: PropertyType;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  furnished?: boolean;
  amenities?: string[];
  minNights?: number;
  cleaningFee?: number;
  postedBy?: "owner" | "broker";
  agentName?: string;
  agentPhone?: string;
  agentAgency?: string;
  latitude: number;
  longitude: number;
  photos?: File[];
  removePhotoIds?: string[];
  video?: File | null;
  removeVideo?: boolean;
  /** Agency listings: building unit types (an empty list clears them), handler, project, go-live time. */
  units?: PropertyUnit[];
  assignedAgentId?: string;
  projectId?: string;
  publishAt?: string;
}

function toFormData(draft: PropertyDraft): FormData {
  const body = new FormData();
  body.append("title", draft.title);
  body.append("county", draft.county);
  body.append("intent", draft.intent);
  body.append("type", draft.type);
  body.append("price", String(draft.price));
  body.append("latitude", String(draft.latitude));
  body.append("longitude", String(draft.longitude));
  if (draft.area) body.append("area", draft.area);
  if (draft.description) body.append("description", draft.description);
  if (draft.bedrooms != null) body.append("bedrooms", String(draft.bedrooms));
  if (draft.bathrooms != null) body.append("bathrooms", String(draft.bathrooms));
  if (draft.furnished != null) body.append("furnished", draft.furnished ? "1" : "0");
  if (draft.minNights != null) body.append("min_nights", String(draft.minNights));
  if (draft.cleaningFee != null) body.append("cleaning_fee", String(draft.cleaningFee));
  if (draft.postedBy) body.append("posted_by", draft.postedBy);
  if (draft.agentName) body.append("agent_name", draft.agentName);
  if (draft.agentPhone) body.append("agent_phone", draft.agentPhone);
  if (draft.agentAgency) body.append("agent_agency", draft.agentAgency);
  (draft.amenities ?? []).forEach((a) => body.append("amenities[]", a));
  (draft.photos ?? []).forEach((f) => body.append("photos[]", f));
  (draft.removePhotoIds ?? []).forEach((id) => body.append("remove_photo_ids[]", id));
  if (draft.video) body.append("video", draft.video);
  if (draft.removeVideo) body.append("remove_video", "1");
  if (draft.assignedAgentId) body.append("assigned_agent_id", draft.assignedAgentId);
  if (draft.projectId) body.append("project_id", draft.projectId);
  if (draft.publishAt) body.append("publish_at", draft.publishAt);
  if (draft.units) {
    // An empty value tells the API to remove every unit type.
    if (draft.units.length === 0) body.append("units", "");
    draft.units.forEach((u, i) => {
      body.append(`units[${i}][name]`, u.name);
      body.append(`units[${i}][bedrooms]`, String(u.bedrooms));
      body.append(`units[${i}][bathrooms]`, String(u.bathrooms));
      body.append(`units[${i}][price]`, String(u.price));
      body.append(`units[${i}][total_units]`, String(u.totalUnits));
      body.append(`units[${i}][available_units]`, String(u.availableUnits));
    });
  }

  return body;
}

export interface CreatedProperty extends MyProperty {
  postingFeeAmount: number;
}

export function useCreateProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (draft: PropertyDraft) => {
      const created = await api.post<ApiMyProperty & { posting_fee_amount: number }>(
        "/user/properties",
        toFormData(draft),
      );
      return { ...mapApiMyProperty(created), postingFeeAmount: created.posting_fee_amount };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-properties"] }),
  });
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: PropertyDraft }) => {
      // Laravel does not parse multipart bodies on PATCH, so the method is
      // spoofed the way the land-listing update does it.
      const body = toFormData(draft);
      body.append("_method", "PATCH");
      return api.post<unknown>(`/user/properties/${id}`, body);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-properties"] }),
  });
}

export function useDeleteProperty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<unknown>(`/user/properties/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-properties"] }),
  });
}

export function useSetPropertyPaused() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, paused }: { id: string; paused: boolean }) =>
      api.patch<unknown>(`/user/properties/${id}/${paused ? "pause" : "resume"}`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-properties"] }),
  });
}

export function useMarkPropertyTaken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.patch<unknown>(`/user/properties/${id}/taken`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-properties"] }),
  });
}

export function useSetPropertyAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: BnbAvailability }) =>
      api.patch<unknown>(`/user/properties/${id}/availability`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-properties"] }),
  });
}
