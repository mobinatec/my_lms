INSERT INTO permissions(key,title,category,description)
VALUES ('coupons.manage','مدیریت تخفیف‌ها و کوپن‌ها','فروش','ساخت و مدیریت کوپن‌های تخفیف و گزارش مصرف')
ON CONFLICT(key) DO NOTHING;

CREATE TABLE IF NOT EXISTS discount_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount_type VARCHAR(16) NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value NUMERIC(14,2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_discount_amount NUMERIC(14,2),
  usage_limit INTEGER,
  per_user_limit INTEGER NOT NULL DEFAULT 1 CHECK (per_user_limit >= 1),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  applicable_plan_keys TEXT[] NOT NULL DEFAULT '{}',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (usage_limit IS NULL OR usage_limit >= 1),
  CHECK (max_discount_amount IS NULL OR max_discount_amount > 0),
  CHECK (discount_type <> 'percent' OR discount_value <= 100)
);
CREATE INDEX IF NOT EXISTS idx_discount_coupons_active_dates
  ON discount_coupons(active, starts_at, ends_at);
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES discount_coupons(id) ON DELETE RESTRICT,
  order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code VARCHAR(64) NOT NULL,
  discount_amount NUMERIC(14,2) NOT NULL CHECK (discount_amount >= 0),
  status VARCHAR(16) NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved','redeemed','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  redeemed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_coupon_status
  ON coupon_redemptions(coupon_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_user
  ON coupon_redemptions(user_id,coupon_id,status);
