import type { Metadata } from "next"
import ProductsIndex from "@/components/products/ProductsIndex"

export const metadata: Metadata = {
  title: "Products — Bobby",
  description: "Tools from the Bobby lab: Ucelot, Component Zoo and more, each one built from our research.",
}

export default function ProductsPage() {
  return <ProductsIndex />
}
