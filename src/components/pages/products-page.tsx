"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "../site/store";
import { ProductCard } from "../site/product-card";
import { PaymentsSection, SectionHead, StepsSection, TrustBar } from "../site/sections";
import { IconArrowRight, IconSearch } from "../ui/icons";
import { formatPeso } from "@/lib/format";

export function ProductsPage() {
  const { data, href } = useStore();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("default");

  const products = useMemo(() => {
    const filtered = data.products.filter((product) =>
      `${product.name} ${product.robux} ${product.badge ?? ""}`.toLowerCase().includes(query.toLowerCase()),
    );
    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "robux-desc") sorted.sort((a, b) => b.robux - a.robux);
    if (sort === "rate") sorted.sort((a, b) => a.price / a.robux - b.price / b.robux);
    return sorted;
  }, [data.products, query, sort]);

  const bestRate = useMemo(() => {
    if (!data.products.length) return null;
    return [...data.products].sort((a, b) => a.price / a.robux - b.price / b.robux)[0];
  }, [data.products]);

  return (
    <>
      <div className="container">
        <div className="page-hero">
          <div className="breadcrumb">
            <Link href={href("/")}>Home</Link>
            <span>/</span>
            <span>Products</span>
          </div>
          <SectionHead
            eyebrow="Robux catalogue"
            title="Every Robux package, one tap away"
            subtitle="Instant codes for Roblox Robux. Pay with GCash or Maya, upload your proof, and the owner verifies your payment manually before delivery."
          />
          <TrustBar />
        </div>

        <div className="row row--wrap row--between" style={{ gap: 12, marginBottom: 20 }}>
          <div className="row" style={{ gap: 10, flex: 1, minWidth: 220 }}>
            <div style={{ position: "relative", flex: 1, minWidth: 180 }}>
              <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}>
                <IconSearch size={16} />
              </span>
              <input
                className="input"
                style={{ paddingLeft: 38 }}
                placeholder="Search packages (e.g. 800)"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search packages"
              />
            </div>
          </div>
          <select className="select" style={{ maxWidth: 210 }} value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort packages">
            <option value="default">Sort: recommended</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="robux-desc">Most Robux first</option>
            <option value="rate">Best rate per Robux</option>
          </select>
        </div>

        {bestRate ? (
          <div className="alert alert--info" style={{ marginBottom: 20 }}>
            <span className="badge badge--green">Best rate</span>
            <div className="small">
              <strong>{bestRate.name}</strong> gives the lowest price per 100 Robux (≈{" "}
              {formatPeso(Math.round((bestRate.price / bestRate.robux) * 100))}).{" "}
              <Link href={href(`/order/${bestRate.slug}`)} className="link-btn">
                Order it now
              </Link>
            </div>
          </div>
        ) : null}

        {products.length ? (
          <div className="grid grid-3">
            {products.map((product, index) => (
              <div key={product.id} className="reveal" style={{ animationDelay: `${index * 45}ms` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <IconSearch size={22} />
            <strong>No packages match “{query}”</strong>
            <button type="button" className="link-btn" onClick={() => setQuery("")}>
              Clear search
            </button>
          </div>
        )}

        <div className="card" style={{ marginTop: 24, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h3 className="h3">Need a bigger package?</h3>
            <p className="small muted">Custom amounts from 1,000 to 10,000 Robux can be arranged — message the owner with the amount you need.</p>
          </div>
          <Link href={href("/contact")} className="btn btn--ghost">
            Request custom amount <IconArrowRight size={15} />
          </Link>
        </div>
      </div>

      <StepsSection />
      <PaymentsSection />
    </>
  );
}
