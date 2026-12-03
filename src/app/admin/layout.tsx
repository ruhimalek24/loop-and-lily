import type { Metadata } from "next";

/* Admin area: never indexed by search engines. Access is enforced by src/proxy.ts and requireAdmin(). */
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="container-page py-10 md:py-14">{children}</div>;
}
