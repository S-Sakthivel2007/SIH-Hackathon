-- Farmer Connect Database Schema
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. App Settings
CREATE TABLE IF NOT EXISTS app_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    helpline_number TEXT DEFAULT '+91 98765 43210',
    sms_enabled BOOLEAN DEFAULT FALSE,
    push_notifications_enabled BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Farmers Table
CREATE TABLE IF NOT EXISTS farmers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    farmer_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    email TEXT NOT NULL,
    village TEXT NOT NULL,
    district TEXT NOT NULL,
    preferred_language TEXT NOT NULL DEFAULT 'en',
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sequence for Farmer IDs (e.g. FRM10001)
CREATE SEQUENCE IF NOT EXISTS farmer_id_seq START WITH 10001;

-- 3. Procurement Centres
CREATE TABLE IF NOT EXISTS procurement_centres (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    district TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    opening_time TIME DEFAULT '09:00:00',
    closing_time TIME DEFAULT '17:00:00',
    status TEXT NOT NULL DEFAULT 'OPEN',
    code_prefix TEXT NOT NULL DEFAULT 'CEN',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Commodities
CREATE TABLE IF NOT EXISTS commodities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Slots
CREATE TABLE IF NOT EXISTS slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    centre_id UUID NOT NULL REFERENCES procurement_centres(id) ON DELETE CASCADE,
    slot_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 10,
    booked_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_centre_slot UNIQUE (centre_id, slot_date, start_time, end_time)
);

-- 6. Tokens
CREATE TABLE IF NOT EXISTS tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    centre_id UUID NOT NULL REFERENCES procurement_centres(id) ON DELETE CASCADE,
    slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
    token_number TEXT NOT NULL,
    token_sequence INTEGER NOT NULL,
    token_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'AVAILABLE',
    booking_id UUID NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_token UNIQUE (centre_id, slot_id, token_number)
);

-- 7. Bookings
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference TEXT UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    centre_id UUID NOT NULL REFERENCES procurement_centres(id),
    slot_id UUID NOT NULL REFERENCES slots(id),
    token_id UUID NULL REFERENCES tokens(id),
    commodity_id UUID NOT NULL REFERENCES commodities(id),
    commodity_name TEXT NOT NULL,
    quantity NUMERIC NOT NULL,
    quantity_unit TEXT NOT NULL DEFAULT 'kg',
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status TEXT NOT NULL DEFAULT 'BOOKED',
    queue_status TEXT NOT NULL DEFAULT 'QUEUE_ASSIGNED',
    estimated_arrival TIMESTAMPTZ,
    estimated_waiting_minutes INTEGER DEFAULT 0,
    estimated_processing_minutes INTEGER DEFAULT 15,
    estimated_departure TIMESTAMPTZ,
    payment_status TEXT DEFAULT 'NOT_REQUIRED',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add foreign key back to tokens for booking_id
ALTER TABLE tokens DROP CONSTRAINT IF EXISTS fk_token_booking;
ALTER TABLE tokens ADD CONSTRAINT fk_token_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL;

-- 8. Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    booking_id UUID NULL REFERENCES bookings(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Queue Status
CREATE TABLE IF NOT EXISTS queue_status (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    centre_id UUID NOT NULL REFERENCES procurement_centres(id) ON DELETE CASCADE,
    slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
    queue_date DATE NOT NULL,
    current_token_sequence INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_queue UNIQUE (centre_id, slot_id, queue_date)
);

-- Indexes for performance & security
CREATE INDEX IF NOT EXISTS idx_farmers_user_id ON farmers(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_centre ON bookings(centre_id);
CREATE INDEX IF NOT EXISTS idx_bookings_slot ON bookings(slot_id);
CREATE INDEX IF NOT EXISTS idx_tokens_centre ON tokens(centre_id);
CREATE INDEX IF NOT EXISTS idx_tokens_slot ON tokens(slot_id);
CREATE INDEX IF NOT EXISTS idx_tokens_date ON tokens(token_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_queue_centre_slot ON queue_status(centre_id, slot_id);

-- Enable Row Level Security
ALTER TABLE farmers ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement_centres ENABLE ROW LEVEL SECURITY;
ALTER TABLE commodities ENABLE ROW LEVEL SECURITY;
ALTER TABLE slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Public read for metadata
CREATE POLICY "Public read centres" ON procurement_centres FOR SELECT USING (true);
CREATE POLICY "Public read commodities" ON commodities FOR SELECT USING (true);
CREATE POLICY "Public read slots" ON slots FOR SELECT USING (true);
CREATE POLICY "Public read app_settings" ON app_settings FOR SELECT USING (true);
CREATE POLICY "Public read queue_status" ON queue_status FOR SELECT USING (true);

-- Farmers RLS: each farmer can only SELECT, INSERT, UPDATE their own profile
CREATE POLICY "Farmers select own profile" ON farmers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Farmers insert own profile" ON farmers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Farmers update own profile" ON farmers FOR UPDATE USING (auth.uid() = user_id);

-- Bookings RLS: each farmer can only SELECT and UPDATE their own bookings
CREATE POLICY "Farmers select own bookings" ON bookings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Farmers update own bookings" ON bookings FOR UPDATE USING (auth.uid() = user_id);

-- Notifications RLS: each farmer can only SELECT and UPDATE their own notifications
CREATE POLICY "Farmers select own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Farmers update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- Atomic Booking Function
CREATE OR REPLACE FUNCTION create_booking_atomic(
    p_user_id UUID,
    p_centre_id UUID,
    p_slot_id UUID,
    p_commodity_id UUID,
    p_commodity_name TEXT,
    p_quantity NUMERIC,
    p_quantity_unit TEXT DEFAULT 'kg'
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_centre RECORD;
    v_slot RECORD;
    v_token RECORD;
    v_booking_id UUID;
    v_booking_ref TEXT;
    v_token_number TEXT;
    v_token_seq INTEGER;
    v_est_wait INTEGER;
    v_booking_record RECORD;
BEGIN
    -- 1. Validate authenticated user
    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'Unauthorized farmer';
    END IF;

    -- 2. Validate centre
    SELECT * INTO v_centre FROM procurement_centres WHERE id = p_centre_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Procurement centre not found';
    END IF;

    -- 3-6. Lock and validate slot
    SELECT * INTO v_slot FROM slots WHERE id = p_slot_id AND centre_id = p_centre_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Slot not found for selected centre';
    END IF;

    IF v_slot.status != 'AVAILABLE' THEN
        RAISE EXCEPTION 'Selected slot is not available';
    END IF;

    -- 7. Check capacity
    IF v_slot.booked_count >= v_slot.capacity THEN
        RAISE EXCEPTION 'Slot capacity is fully booked';
    END IF;

    -- 8-10. Find or generate token safely
    v_token_seq := v_slot.booked_count + 1;
    v_token_number := COALESCE(v_centre.code_prefix, 'CEN') || '-' || LPAD(v_token_seq::TEXT, 3, '0');

    -- Insert or reserve token
    INSERT INTO tokens (centre_id, slot_id, token_number, token_sequence, token_date, status)
    VALUES (p_centre_id, p_slot_id, v_token_number, v_token_seq, v_slot.slot_date, 'RESERVED')
    RETURNING * INTO v_token;

    -- 11. Increment booked count and update status if full
    UPDATE slots
    SET booked_count = booked_count + 1,
        status = CASE WHEN booked_count + 1 >= capacity THEN 'FULL' ELSE 'AVAILABLE' END,
        updated_at = NOW()
    WHERE id = p_slot_id;

    -- 12. Create Booking
    v_booking_ref := 'BK-' || TO_CHAR(NOW(), 'YYMMDD') || '-' || SUBSTRING(gen_random_uuid()::TEXT, 1, 6);
    v_est_wait := (v_token_seq - 1) * 15;

    INSERT INTO bookings (
        booking_reference,
        user_id,
        centre_id,
        slot_id,
        token_id,
        commodity_id,
        commodity_name,
        quantity,
        quantity_unit,
        booking_date,
        start_time,
        end_time,
        status,
        queue_status,
        estimated_arrival,
        estimated_waiting_minutes,
        estimated_processing_minutes,
        estimated_departure
    ) VALUES (
        v_booking_ref,
        p_user_id,
        p_centre_id,
        p_slot_id,
        v_token.id,
        p_commodity_id,
        p_commodity_name,
        p_quantity,
        p_quantity_unit,
        v_slot.slot_date,
        v_slot.start_time,
        v_slot.end_time,
        'BOOKED',
        'QUEUE_ASSIGNED',
        NOW() + (v_est_wait || ' minutes')::INTERVAL,
        v_est_wait,
        15,
        NOW() + ((v_est_wait + 15) || ' minutes')::INTERVAL
    ) RETURNING * INTO v_booking_record;

    -- Link token back to booking
    UPDATE tokens SET booking_id = v_booking_record.id WHERE id = v_token.id;

    -- 13. Create Notification
    INSERT INTO notifications (
        user_id,
        booking_id,
        type,
        title,
        message
    ) VALUES (
        p_user_id,
        v_booking_record.id,
        'BOOKING_CONFIRMED',
        'Booking Confirmed',
        'Your procurement booking for ' || p_commodity_name || ' (' || p_quantity || ' ' || p_quantity_unit || ') is confirmed with Token ' || v_token_number
    );

    -- 14. Return JSON
    RETURN jsonb_build_object(
        'success', true,
        'booking_id', v_booking_record.id,
        'booking_reference', v_booking_ref,
        'token_number', v_token_number,
        'token_sequence', v_token_seq,
        'estimated_waiting_minutes', v_est_wait,
        'centre_name', v_centre.name,
        'date', v_slot.slot_date,
        'time', v_slot.start_time || ' - ' || v_slot.end_time
    );
END;
$$;