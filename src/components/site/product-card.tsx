"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPeso, robuxLabel } from "@/lib/format";
import { useHref } from "./store";
import { IconArrowRight, IconBolt } from "../ui/icons";

export function ProductCard({ product, featured }: { product: Product; featured?: boolean }) {
  const href = useHref();
  const perHundred = product.robux > 0 ? (product.price / product.robux) * 100 : 0;

  return (
    <article className={`product-card ${featured || product.featured ? "product-card--featured" : ""}`}>
      <div className="product-card__top">
        <div className="row" style={{ gap: 12 }}>
          <div className="product-card__icon" aria-hidden="true">
            {product.robux >= 1000 ? "1K" : product.robux}
          </div>
          <div>
            <h3 className="product-card__name">{product.name}</h3>
            <p className="tiny muted">Roblox Robux · Instant code</p>
          </div>
        </div>
        {product.badge ? <span className="badge badge--cyan">{product.badge}</span> : null}
      </div>

      <p className="product-card__desc">{product.description}</p>

      <div className="product-card__price-row">
        <span className="product-card__price">{formatPeso(product.price)}</span>
        {product.compare_price && product.compare_price > product.price ? (
          <>
            <span className="product-card__compare">{formatPeso(product.compare_price)}</span>
            <span className="badge badge--green">
              Save {formatPeso(product.compare_price - product.price)}
            </span>
          </>
        ) : null}
      </div>

      <div className="product-card__rate">
        <span>≈ {formatPeso(Math.round(perHundred))} per 100 Robux</span>
        <span>·</span>
        <span>{product.delivery_time ?? "1–5 min"}</span>
      </div>

      <Link href={href(`/order/${product.slug}`)} className="btn btn--block product-card__cta">
        <IconBolt size={17} />
        Order {robuxLabel(product.robux)}
        <IconArrowRight size={16} />
      </Link>
    </article>
  );
}
