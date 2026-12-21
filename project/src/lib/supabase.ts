import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  full_name: string;
  role: string;
  phone: string;
  created_at: string;
};

export type Car = {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  vin: string;
  price: number;
  mileage: number;
  fuel_type: string;
  transmission: string;
  status: 'available' | 'sold' | 'reserved';
  image_url: string;
  description: string;
  created_at: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  id_number: string;
  created_at: string;
};

export type Sale = {
  id: string;
  car_id: string;
  customer_id: string;
  salesperson_id: string | null;
  sale_price: number;
  sale_date: string;
  payment_method: string;
  notes: string;
  created_at: string;
  cars?: Car;
  customers?: Customer;
  profiles?: Profile;
};
