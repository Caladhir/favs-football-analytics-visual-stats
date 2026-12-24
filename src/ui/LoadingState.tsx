export default function LoadingState(_props: { message?: string }) {
  return (
    <div className="min-h-screen bg-muted rounded-3xl p-1">
      <p className="text-center text-foreground mt-6 font-black text-2xl">
        Loading...
      </p>
    </div>
  );
}
