import { Link } from "react-router-dom";
export default function NotFoundPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-gradient">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">The page doesn't exist or has been moved.</p>
        <Link to="/" className="mt-6 inline-block px-4 py-2 rounded-md bg-gradient-primary text-primary-foreground shadow-glow text-sm font-medium">Go home</Link>
      </div>
    </div>
  );
}
