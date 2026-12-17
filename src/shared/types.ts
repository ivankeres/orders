export type VolumeUnit = 'ml' | 'g' | 'pcs';
export type OrderStatus = 'new' | 'confirmed' | 'paid' | 'shipped' | 'done' | 'cancelled';
export type Currency = 'Br' | '₽' | '$' | '€';

export interface Product {
  id: string;
  name: string;
  photos: string[];
  volume_value: number;
  volume_unit: VolumeUnit;
  price: number; // в основных единицах валюты (рубли), не в копейках
  cost?: number;
  stock?: number;
  category?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}
export interface Client {
  id: string;
  name: string;
  phone?: string;
  contact?: string;
  note?: string;
  created_at: string;
  updated_at: string;
}
export interface OrderItem {
  id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  product_name_snapshot: string;
}
export interface StatusHistory {
  status: OrderStatus;
  changed_at: string;
}
export interface Order {
  id: string;
  number: number;
  client_id: string;
  created_at: string;
  deadline?: string;
  status: OrderStatus;
  discount_percent: number;
  comment?: string;
  prepaid: number;
  items: OrderItem[];
  history: StatusHistory[];
  updated_at: string;
}
export interface Settings {
  masterName: string;
  currency: Currency;
  notifDeadlines: boolean;
  notifNewOrders: boolean;
  locale: 'ru';
}
export interface Meta {
  key: string;
  value: unknown;
}
