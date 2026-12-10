ALTER TABLE "Category" ADD COLUMN "nameKm" TEXT;

CREATE UNIQUE INDEX "Category_restaurantId_name_ci_key"
ON "Category" ("restaurantId", lower("name"));

ALTER TABLE "MenuItem" DROP CONSTRAINT "MenuItem_categoryId_fkey";
ALTER TABLE "MenuItem"
ADD CONSTRAINT "MenuItem_categoryId_fkey"
FOREIGN KEY ("categoryId") REFERENCES "Category"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
