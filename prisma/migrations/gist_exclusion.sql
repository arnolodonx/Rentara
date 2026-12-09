-- Custom PostgreSQL GiST exclusion constraint to prevent overlapping active bookings
-- Run after initial Prisma migration (prisma migrate dev / prisma db push)

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS bookings_no_overlap;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (
    "productId" WITH =,
    tsrange("startAt", "endAt") WITH &&
  )
  WHERE (
    status IN (
      'PENDING_OWNER',
      'AWAITING_PAYMENT',
      'CONFIRMED',
      'READY_FOR_HANDOVER',
      'ON_RENTAL',
      'RETURN_PENDING',
      'DISPUTED'
    )
  );
