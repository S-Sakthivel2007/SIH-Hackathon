-- Seed Data for Farmer Connect

-- App Settings
INSERT INTO app_settings (helpline_number, sms_enabled, push_notifications_enabled)
VALUES ('+91 98765 43210', false, false)
ON CONFLICT DO NOTHING;

-- Procurement Centres
INSERT INTO procurement_centres (id, name, address, district, latitude, longitude, opening_time, closing_time, status, code_prefix)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'Kovilpatti Procurement Centre', 'Main Road, Pasuvanthanai Junction, Kovilpatti', 'Thoothukudi', 9.1724, 77.8682, '09:00:00', '17:00:00', 'OPEN', 'KOV'),
    ('22222222-2222-2222-2222-222222222222', 'Thanjavur Procurement Centre', 'Regulated Market Yard, Old Bus Stand Road, Thanjavur', 'Thanjavur', 10.7870, 79.1378, '09:00:00', '17:00:00', 'OPEN', 'THJ'),
    ('33333333-3333-3333-3333-333333333333', 'Kumbakonam Procurement Centre', 'Agri Marketing Complex, Gandhi Road, Kumbakonam', 'Thanjavur', 10.9602, 79.3845, '09:00:00', '17:00:00', 'OPEN', 'KUM'),
    ('44444444-4444-4444-4444-444444444444', 'Mayiladuthurai Procurement Centre', 'Direct Purchase Centre, Railway Feeder Road, Mayiladuthurai', 'Mayiladuthurai', 11.1075, 79.6524, '09:00:00', '17:00:00', 'OPEN', 'MAY')
ON CONFLICT DO NOTHING;

-- Commodities
INSERT INTO commodities (id, name, status)
VALUES 
    ('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Paddy', 'ACTIVE'),
    ('aaaaaaa2-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Wheat', 'ACTIVE'),
    ('aaaaaaa3-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Maize', 'ACTIVE'),
    ('aaaaaaa4-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Groundnut', 'ACTIVE'),
    ('aaaaaaa5-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Sugarcane', 'ACTIVE'),
    ('aaaaaaa6-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Other', 'ACTIVE')
ON CONFLICT DO NOTHING;

-- Slots for Kovilpatti, Thanjavur, Kumbakonam, Mayiladuthurai for today and the next 7 days
DO $$
DECLARE
    c RECORD;
    d DATE;
    day_offset INTEGER;
BEGIN
    FOR c IN SELECT id FROM procurement_centres LOOP
        FOR day_offset IN 0..7 LOOP
            d := CURRENT_DATE + day_offset;
            
            INSERT INTO slots (centre_id, slot_date, start_time, end_time, capacity, booked_count, status)
            VALUES 
                (c.id, d, '09:00:00', '10:00:00', 10, 0, 'AVAILABLE'),
                (c.id, d, '10:00:00', '11:00:00', 10, 0, 'AVAILABLE'),
                (c.id, d, '11:00:00', '12:00:00', 10, 0, 'AVAILABLE'),
                (c.id, d, '12:00:00', '13:00:00', 10, 0, 'AVAILABLE'),
                (c.id, d, '14:00:00', '15:00:00', 10, 0, 'AVAILABLE'),
                (c.id, d, '15:00:00', '16:00:00', 10, 0, 'AVAILABLE'),
                (c.id, d, '16:00:00', '17:00:00', 10, 0, 'AVAILABLE')
            ON CONFLICT (centre_id, slot_date, start_time, end_time) DO NOTHING;
        END LOOP;
    END LOOP;
END;
$$;