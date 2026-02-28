import { useCallback, useEffect, useRef, useState } from "react";

interface Article {
  id: number;
  comment: string;
  created_at: string;
  user_name?: string;
}

function Articles() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const isIntersectingRef = useRef(false);

  // 最新の状態をrefで保持
  const stateRef = useRef({ hasMore, isLoading, nextPage });
  stateRef.current = { hasMore, isLoading, nextPage };

  const fetchArticlesRef = useRef<(page?: number) => void>(() => {});

  const fetchArticles = async (page: number = 1) => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/articles?page=${page}`);
      if (!res.ok) {
        setError(`Failed to fetch articles: ${res.statusText}`);
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      setArticles((prev) => [...prev, ...data.articles]);
      setHasMore(data.has_next_page);
      setNextPage(data.next_page);
    } catch (e) {
      setError(`Network error: ${e}`);
    } finally {
      setIsLoading(false);
    }
  };

  fetchArticlesRef.current = fetchArticles;

  // 初回読み込み
  useEffect(() => {
    fetchArticles(1);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  // callback refでIntersectionObserverを設定
  const loadMoreRef = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    if (node) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          isIntersectingRef.current = entries[0].isIntersecting;
          const { hasMore, isLoading, nextPage } = stateRef.current;
          if (entries[0].isIntersecting && hasMore && !isLoading && nextPage) {
            fetchArticlesRef.current(nextPage);
          }
        },
        { threshold: 0.5 },
      );
      observerRef.current.observe(node);
    }
  }, []);

  // nextPageが設定された時点で、loadMore要素が見えていれば追加読み込み
  useEffect(() => {
    if (nextPage && hasMore && !isLoading && isIntersectingRef.current) {
      fetchArticles(nextPage);
    }
  }, [nextPage, hasMore, isLoading]);

  const isEmpty = !isLoading && articles.length === 0 && !hasMore;

  return (
    <div className="articles" style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      {/* フローティングボタン */}
      <a
        href="/users"
        style={{
          position: "fixed",
          top: "20px",
          right: "20px",
          color: "#fff",
          backgroundColor: "#3498db",
          textDecoration: "none",
          fontWeight: 500,
          padding: "12px 20px",
          borderRadius: "8px",
          boxShadow: "0 4px 12px rgba(52, 152, 219, 0.4)",
          zIndex: 1000,
        }}
      >
        ユーザー一覧 →
      </a>

      <h1 style={{ marginBottom: "20px", color: "#2c3e50" }}>Articles</h1>

      {error && <p className="error" style={{ color: "red" }}>{error}</p>}

      {isEmpty ? (
        <div style={{
          textAlign: "center",
          padding: "60px 20px",
          background: "#f8f9fa",
          borderRadius: "8px",
          color: "#666"
        }}>
          <p style={{ fontSize: "1.2rem", marginBottom: "16px" }}>
            まだ誰もフォローしていません
          </p>
          <a
            href="/users"
            style={{
              display: "inline-block",
              color: "#fff",
              backgroundColor: "#3498db",
              textDecoration: "none",
              padding: "12px 24px",
              borderRadius: "6px",
              fontWeight: 500
            }}
          >
            ユーザーをフォローする
          </a>
        </div>
      ) : (
        <>
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead>
              <tr>
                <th style={{ border: "1px solid #DDD", padding: "8px" }}>ID</th>
                <th style={{ border: "1px solid #DDD", padding: "8px" }}>User</th>
                <th style={{ border: "1px solid #DDD", padding: "8px" }}>Comment</th>
                <th style={{ border: "1px solid #DDD", padding: "8px" }}>Created At</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((article) => (
                <tr key={article.id} style={{ height: "80px" }}>
                  <td style={{ border: "1px solid #DDD", padding: "8px" }}>{article.id}</td>
                  <td style={{ border: "1px solid #DDD", padding: "8px" }}>{article.user_name}</td>
                  <td style={{ border: "1px solid #DDD", padding: "8px" }}>{article.comment}</td>
                  <td style={{ border: "1px solid #DDD", padding: "8px" }}>
                    {new Date(article.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div ref={loadMoreRef} style={{ height: "50px", margin: "20px 0", textAlign: "center" }}>
            {isLoading && <p>Loading... ({articles.length} articles loaded)</p>}
            {!hasMore && articles.length > 0 && <p>All articles loaded ({articles.length} total)</p>}
          </div>
        </>
      )}

      {isLoading && articles.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px" }}>
          <p>Loading...</p>
        </div>
      )}
    </div>
  );
}

export default Articles;
