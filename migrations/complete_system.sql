-- Add new tables for complete AgriVault system

-- Prices table
CREATE TABLE IF NOT EXISTS prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crop_type VARCHAR(50) NOT NULL,
    variety VARCHAR(100),
    grade VARCHAR(20),
    price_per_kg DECIMAL(10,2) NOT NULL,
    market_location VARCHAR(100),
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Warehouses table
CREATE TABLE IF NOT EXISTS warehouses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_name VARCHAR(200) NOT NULL,
    location VARCHAR(200) NOT NULL,
    district VARCHAR(100) NOT NULL,
    chiefdom VARCHAR(100),
    capacity_kg DECIMAL(12,2),
    manager_name VARCHAR(100),
    manager_phone VARCHAR(20),
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Intake receipts table (if not exists)
CREATE TABLE IF NOT EXISTS intake_receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID REFERENCES farmers(id),
    warehouse_id UUID REFERENCES warehouses(id),
    crop_type VARCHAR(50) NOT NULL,
    variety VARCHAR(100),
    grade VARCHAR(20),
    bags_count INTEGER,
    gross_weight_kg DECIMAL(10,2),
    tare_weight_kg DECIMAL(10,2),
    net_weight_kg DECIMAL(10,2),
    moisture_content DECIMAL(5,2),
    price_per_kg DECIMAL(10,2),
    gross_value DECIMAL(12,2),
    advance_amount DECIMAL(12,2),
    balance_amount DECIMAL(12,2),
    receipt_number VARCHAR(50) UNIQUE,
    quality_notes TEXT,
    created_by UUID,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Insert default warehouses
INSERT INTO warehouses (warehouse_name, location, district, chiefdom, capacity_kg) VALUES
('Freetown Central Warehouse', 'Cockerill', 'Western Area', 'Freetown', 500000),
('Bo Regional Warehouse', 'Bo Town', 'Bo', 'Bo', 300000),
('Makeni Warehouse', 'Makeni City', 'Bombali', 'Makeni', 250000),
('Kenema Warehouse', 'Kenema Town', 'Kenema', 'Kenema', 200000),
('Waterloo Community Store', 'Waterloo', 'Western Area', 'Waterloo', 50000)
ON CONFLICT DO NOTHING;

-- Insert default prices for today
INSERT INTO prices (crop_type, variety, grade, price_per_kg, market_location, date) VALUES
('Rice', 'NERICA', 'A', 8500, 'Freetown', CURRENT_DATE),
('Rice', 'NERICA', 'B', 7200, 'Freetown', CURRENT_DATE),
('Cassava', 'Local', 'A', 2500, 'Freetown', CURRENT_DATE),
('Groundnut', 'Local', 'A', 12000, 'Freetown', CURRENT_DATE),
('Palm Oil', 'Local', 'A', 15000, 'Freetown', CURRENT_DATE),
('Cocoa', 'Local', 'A', 35000, 'Freetown', CURRENT_DATE),
('Coffee', 'Local', 'A', 28000, 'Freetown', CURRENT_DATE)
ON CONFLICT DO NOTHING;
