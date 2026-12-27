import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-xl justify-items-start gap-5 px-6 py-20">
      <h1 className="text-[44px]">This page does not exist</h1>
      <p className="text-muted">Check the address, or start again from the first page.</p>
      <ButtonLink href="/">Go to the first page</ButtonLink>
    </main>
  );
}
