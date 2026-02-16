import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <section className="mx-auto max-w-xl">
      <div className="ui-panel space-y-3 bg-[linear-gradient(150deg,#ffffff_0%,#eef8f5_100%)] p-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">404 error</p>
        <h1 className="text-4xl font-semibold text-slate-900">Page not found</h1>
        <p className="text-slate-600">The page you are looking for does not exist.</p>
        <Link to="/" className="inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
          Go home
        </Link>
      </div>
    </section>
  );
}

export default NotFound;
