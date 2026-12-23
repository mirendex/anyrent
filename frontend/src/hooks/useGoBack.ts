import { useNavigate } from 'react-router-dom';

/** Goes to the previous page of the site, or to `fallback` if the visit has started from this one. */
export const useGoBack = (fallback: string) => {
  const navigate = useNavigate();
  return () => {
    // React Router numbers the pages of a visit. Unlike the location key it survives redirects.
    const pageIndex: number = window.history.state?.idx ?? 0;
    if (pageIndex > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  };
};
