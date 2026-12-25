import { Link } from "react-router-dom";
import { useTitle } from "@/hooks/use-title";

const NotFound = () => {
  useTitle("Page not found");
  return (
    <div className="page max-w-2xl py-20 sm:py-28">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Page not found</h1>
      <p className="mt-4 text-lg text-muted-foreground">This address doesn't lead anywhere. To check a repository, search for it by owner/repo.</p>
      <Link to="/" className="btn-primary mt-8 h-11 px-5">Go to search</Link>
    </div>
  );
};

export default NotFound;
