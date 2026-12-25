/** Types of the API responses. Field names match the backend serializers. */

export interface City {
  id: number;
  name: string;
  region: string;
  country: string;
}

export interface District {
  id: number;
  name: string;
  city: number;
}

export interface Category {
  id: number;
  name: string;
  image_url: string | null;
  thumbnail_url: string | null;
  medium_url: string | null;
}

export interface Subcategory extends Category {
  category: number;
}

export interface User {
  id: number;
  phone_number: string;
  email: string | null;
}

export interface UserProfile {
  id: number;
  user: User;
  first_name: string;
  last_name: string;
  bio: string;
  city: City | null;
  is_verified: boolean;
  avatar_url: string | null;
  avatar_thumbnail_url: string | null;
  avatar_medium_url: string | null;
}

/** Another user inside chats, bookings, reviews and notifications. */
export interface UserSummary {
  id: number;
  first_name: string;
  avatar_thumbnail_url: string | null;
  avatar_medium_url: string | null;
  is_deleted: boolean;
}

export interface PublicUserProfile extends UserSummary {
  date_joined: string;
  last_seen: string | null;
  city: City | null;
  bio: string;
  total_transactions: number;
  active_listings_count: number;
  average_rating: number;
  reviews_count: number;
}

export interface ItemImage {
  id: number;
  order: number;
  image_url: string | null;
  thumbnail_url: string | null;
  medium_url: string | null;
  large_url: string | null;
}

/** Dates in the YYYY-MM-DD format, both ends included. */
export interface ApiDateRange {
  start_date: string;
  end_date: string;
}

/** The check that a listing has to pass before it becomes public. */
export interface ListingCheck {
  status: 'checking' | 'needs_changes' | 'in_review';
  findings: { type: string; title: string; detail: string }[];
  /** Message of the moderator. */
  note: string;
  can_ask_a_person: boolean;
}

export interface Item {
  id: number;
  owner: number;
  category: number | null;
  subcategory: number | null;
  name: string;
  description: string;
  price_per_day: number;
  price_per_week: number | null;
  price_per_month: number | null;
  deposit: number | null;
  city: City;
  district: District | null;
  min_rent_duration: number;
  max_rent_duration: number | null;
  views: number;
  created_at: string;
  is_published: boolean;
  images: ItemImage[];
  owner_unavailable_periods: ApiDateRange[];
  /** Only the owner gets it. Null when the listing is public or nobody asked to publish it. */
  check?: ListingCheck | null;
  booking_requests_info: (ApiDateRange & { id: number; status: 'pending' | 'approved' })[];
}

export interface Page<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed' | 'expired';

export interface Booking extends ApiDateRange {
  id: number;
  status: BookingStatus;
  created_at: string;
  updated_at: string;
  item: number;
  requester: number;
  owner_id: number;
  item_details: Item;
  requester_details: UserSummary;
  owner_details: UserSummary;
  /** The price and the deposit are fixed when the request is created. */
  total_price: number;
  deposit: number | null;
  has_my_review: boolean;
  /** Review of the other side, null until it is published. */
  other_review_details: {
    id: number;
    rating: number;
    comment: string;
    reviewer_name: string;
    created_at: string;
  } | null;
  /** Null until the rental is completed. */
  review_deadline: string | null;
}

export interface Review {
  id: number;
  reviewer_id: number;
  reviewee_id: number;
  item_id: number | null;
  item_name: string | null;
  rating: number;
  comment: string;
  /** A review is pending until the other side leaves one too or the review period ends. */
  status: 'pending' | 'published';
  created_at: string;
  reviewer_details: UserSummary;
}

export interface WishlistEntry {
  id: number;
  item: number;
  item_details: Item;
}

export interface Chat {
  id: number;
  /** Null in the support chat and when the listing no longer exists. */
  item_details: Item | null;
  created_at: string;
  last_message_at: string;
  other_participant: (UserSummary & { last_seen: string | null }) | null;
  last_message_details: {
    id: number;
    content: string;
    created_at: string;
    sender_id: number;
    is_unread: boolean;
  } | null;
}

export interface Message {
  id: number;
  chat: number;
  sender: number;
  recipient: number;
  content: string;
  created_at: string;
  is_read: boolean;
  /** A signed link, it works for a day or two. */
  attachment_url: string | null;
  attachment_filename: string;
  attachment_mime_type: string;
  /** Id assigned by the client before the server answered. */
  temp_id: string | null;
}

export type NotificationType =
  | 'message'
  | 'booking_request'
  | 'booking_approved'
  | 'booking_rejected'
  | 'booking_cancelled'
  | 'booking_completed'
  | 'booking_expired'
  | 'review'
  | 'listing'
  | 'system';

export interface Notification {
  id: number;
  notification_type: NotificationType;
  title: string;
  message: string;
  sender_details: UserSummary | null;
  related_object_type: string | null;
  related_object_id: number | null;
  data: { url?: string; [key: string]: unknown };
  is_read: boolean;
  created_at: string;
}

export interface FaqCategory {
  id: number;
  name: string;
  order: number;
  items: { id: number; question: string; answer: string; order: number }[];
}
