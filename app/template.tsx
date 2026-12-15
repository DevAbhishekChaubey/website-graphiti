import CardDepthFX from "@/components/CardDepthFX";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-enter">
      <CardDepthFX />
      {children}
    </div>
  );
}
