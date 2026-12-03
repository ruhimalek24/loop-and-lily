-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "availability" AS ENUM ('in-stock', 'low-stock', 'made-to-order', 'sold-out');

-- CreateEnum
CREATE TYPE "product_badge" AS ENUM ('bestseller', 'new', 'limited');

-- CreateTable
CREATE TABLE "categories" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "image" JSONB NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category_id" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "compare_at_price" INTEGER,
    "short_description" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "details" TEXT[],
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "availability" "availability" NOT NULL DEFAULT 'in-stock',
    "badges" "product_badge"[],
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "added_on" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "making_hours" INTEGER NOT NULL,
    "image" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_category_id_idx" ON "products"("category_id");

-- CreateIndex
CREATE INDEX "products_availability_idx" ON "products"("availability");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Hand-written CHECK constraints (Prisma's schema language cannot express these).
-- They protect the data even if a bug or a manual SQL insert skips the app's Zod validation.
-- A violation reaches the app as Prisma error P2039 (PostgreSQL 23514).
-- ---------------------------------------------------------------------------
ALTER TABLE "categories"
  ADD CONSTRAINT "categories_slug_format_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "categories_name_not_blank_check" CHECK (btrim("name") <> '');

ALTER TABLE "products"
  ADD CONSTRAINT "products_slug_format_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "products_name_not_blank_check" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "products_price_positive_check" CHECK ("price" > 0),
  ADD CONSTRAINT "products_compare_at_price_check" CHECK ("compare_at_price" IS NULL OR "compare_at_price" > "price"),
  ADD CONSTRAINT "products_rating_range_check" CHECK ("rating" >= 0 AND "rating" <= 5),
  ADD CONSTRAINT "products_review_count_check" CHECK ("review_count" >= 0),
  ADD CONSTRAINT "products_making_hours_check" CHECK ("making_hours" > 0);
