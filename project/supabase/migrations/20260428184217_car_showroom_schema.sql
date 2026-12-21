
/*
  # Car Showroom Management System Schema

  1. New Tables
    - `profiles` - Staff/admin user profiles linked to auth.users
      - `id` (uuid, PK, references auth.users)
      - `full_name` (text)
      - `role` (text: admin, sales_rep, manager)
      - `phone` (text)
      - `created_at` (timestamptz)

    - `cars` - Vehicle inventory
      - `id` (uuid, PK)
      - `make` (text) - Brand e.g. Toyota
      - `model` (text)
      - `year` (int)
      - `color` (text)
      - `vin` (text, unique)
      - `price` (numeric)
      - `mileage` (int)
      - `fuel_type` (text)
      - `transmission` (text)
      - `status` (text: available, sold, reserved)
      - `image_url` (text)
      - `description` (text)
      - `created_at` (timestamptz)

    - `customers` - Customer records
      - `id` (uuid, PK)
      - `name` (text)
      - `email` (text, unique)
      - `phone` (text)
      - `address` (text)
      - `id_number` (text) - National ID / Driver's license
      - `created_at` (timestamptz)

    - `sales` - Sales transactions
      - `id` (uuid, PK)
      - `car_id` (uuid, FK cars)
      - `customer_id` (uuid, FK customers)
      - `salesperson_id` (uuid, FK profiles)
      - `sale_price` (numeric)
      - `sale_date` (date)
      - `payment_method` (text)
      - `notes` (text)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Authenticated users can read/write all tables (showroom staff context)

  3. Seed Data
    - Sample cars, customers, and sales for demonstration
*/

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'sales_rep',
  phone text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Cars table
CREATE TABLE IF NOT EXISTS cars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  make text NOT NULL,
  model text NOT NULL,
  year int NOT NULL,
  color text NOT NULL DEFAULT '',
  vin text UNIQUE NOT NULL,
  price numeric(12,2) NOT NULL DEFAULT 0,
  mileage int NOT NULL DEFAULT 0,
  fuel_type text NOT NULL DEFAULT 'Petrol',
  transmission text NOT NULL DEFAULT 'Automatic',
  status text NOT NULL DEFAULT 'available',
  image_url text DEFAULT '',
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cars ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view cars"
  ON cars FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert cars"
  ON cars FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update cars"
  ON cars FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete cars"
  ON cars FOR DELETE
  TO authenticated
  USING (true);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text NOT NULL DEFAULT '',
  address text DEFAULT '',
  id_number text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view customers"
  ON customers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update customers"
  ON customers FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete customers"
  ON customers FOR DELETE
  TO authenticated
  USING (true);

-- Sales table
CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  salesperson_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  sale_price numeric(12,2) NOT NULL,
  sale_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text NOT NULL DEFAULT 'Cash',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view sales"
  ON sales FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert sales"
  ON sales FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update sales"
  ON sales FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete sales"
  ON sales FOR DELETE
  TO authenticated
  USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cars_status ON cars(status);
CREATE INDEX IF NOT EXISTS idx_cars_make ON cars(make);
CREATE INDEX IF NOT EXISTS idx_sales_car_id ON sales(car_id);
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_sale_date ON sales(sale_date);

-- Seed sample cars
INSERT INTO cars (make, model, year, color, vin, price, mileage, fuel_type, transmission, status, image_url, description) VALUES
('Toyota', 'Camry', 2024, 'Pearl White', 'VIN-TOY-CAM-001', 32500.00, 0, 'Petrol', 'Automatic', 'available', 'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg', 'Brand new Toyota Camry with advanced safety features and a smooth ride.'),
('BMW', '5 Series', 2023, 'Midnight Black', 'VIN-BMW-5S-002', 62000.00, 5200, 'Petrol', 'Automatic', 'available', 'https://images.pexels.com/photos/892522/pexels-photo-892522.jpeg', 'Luxury sedan with premium interior and powerful engine.'),
('Honda', 'Civic', 2024, 'Sonic Gray', 'VIN-HON-CIV-003', 24800.00, 0, 'Petrol', 'CVT', 'available', 'https://images.pexels.com/photos/1545743/pexels-photo-1545743.jpeg', 'Sporty and fuel-efficient hatchback perfect for city driving.'),
('Mercedes-Benz', 'E-Class', 2023, 'Silver', 'VIN-MBZ-ECL-004', 75000.00, 8000, 'Petrol', 'Automatic', 'reserved', 'https://images.pexels.com/photos/358070/pexels-photo-358070.jpeg', 'Executive sedan with cutting-edge technology and refined comfort.'),
('Ford', 'Mustang GT', 2023, 'Race Red', 'VIN-FOR-MSG-005', 48500.00, 3100, 'Petrol', 'Manual', 'available', 'https://images.pexels.com/photos/112460/pexels-photo-112460.jpeg', 'Iconic American muscle car with a 5.0L V8 engine.'),
('Audi', 'Q5', 2024, 'Navarra Blue', 'VIN-AUD-Q5-006', 55000.00, 0, 'Petrol', 'Automatic', 'available', 'https://images.pexels.com/photos/244206/pexels-photo-244206.jpeg', 'Premium SUV combining performance with elegance.'),
('Toyota', 'RAV4 Hybrid', 2024, 'Magnetic Gray', 'VIN-TOY-R4H-007', 38900.00, 0, 'Hybrid', 'CVT', 'available', 'https://images.pexels.com/photos/1007410/pexels-photo-1007410.jpeg', 'Efficient hybrid SUV with all-wheel drive capability.'),
('Chevrolet', 'Corvette', 2023, 'Accelerate Yellow', 'VIN-CHV-CVT-008', 72000.00, 1500, 'Petrol', 'Automatic', 'sold', 'https://images.pexels.com/photos/163210/automotive-car-vehicle-sport-163210.jpeg', 'Mid-engine sports car with breathtaking performance.')
ON CONFLICT (vin) DO NOTHING;

-- Seed sample customers
INSERT INTO customers (name, email, phone, address, id_number) VALUES
('James Wilson', 'james.wilson@example.com', '+1-555-0101', '123 Oak Street, Dallas, TX 75201', 'DL-TX-987654'),
('Sarah Johnson', 'sarah.johnson@example.com', '+1-555-0102', '456 Maple Ave, Houston, TX 77001', 'DL-TX-876543'),
('Michael Brown', 'michael.brown@example.com', '+1-555-0103', '789 Pine Rd, Austin, TX 78701', 'DL-TX-765432'),
('Emily Davis', 'emily.davis@example.com', '+1-555-0104', '321 Elm Blvd, San Antonio, TX 78201', 'DL-TX-654321'),
('Robert Martinez', 'robert.martinez@example.com', '+1-555-0105', '654 Cedar Ln, Fort Worth, TX 76101', 'DL-TX-543210')
ON CONFLICT (email) DO NOTHING;
