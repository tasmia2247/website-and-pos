import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, type PageData } from '../lib/api';
import { useAppState } from '../state/AppState';

export default function StaticPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useAppState();
  const [page, setPage] = useState<PageData | null>(null);

  useEffect(() => {
    if (!slug) return;
    setPage(null);
    api.getPage(slug).then(setPage).catch(() => setPage(null));
  }, [slug]);

  if (!page) return <div className="container section"><div className="spinner" /></div>;

  return (
    <div className="container section">
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        <h1 style={{ fontStyle: 'italic', fontWeight: 300, marginBottom: 24 }}>
          {t(page.title_en, page.title_bn)}
        </h1>
        <div className="prose" style={{ whiteSpace: 'pre-wrap' }}>
          {t(page.content_en, page.content_bn)}
        </div>
      </div>
    </div>
  );
}
