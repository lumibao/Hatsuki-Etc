import { getProducts } from "@/lib/site-data";
import { ProductsClient } from "@/components/admin/products-client";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = getProducts(true);
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Products & prices</h1>
          <p className="admin-page-sub">Add packages, change Robux prices, hide a package or feature it on the home page.</p>
        </div>
      </div>
      <ProductsClient products={products} />
    </>
  );
}
