import { Suspense, type ReactNode } from "react";
import { fetchPublicSettings } from "@/lib/public-api";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

async function DynamicNavbar() {
  const { settings } = await fetchPublicSettings();
  return <Navbar agencyName={settings.agencyName} logoUrl={settings.logoUrl} />;
}

async function DynamicFooter() {
  const { settings } = await fetchPublicSettings();
  return <Footer settings={settings} />;
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<Navbar />}>
        <DynamicNavbar />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Suspense fallback={<Footer />}>
        <DynamicFooter />
      </Suspense>
    </>
  );
}
