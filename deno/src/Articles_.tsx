import { useCallback, useEffect, useRef, useState } from "react";

interface Article {
  id: number;
  comment: string;
  created_at: string;
}

interface StreamCompleteData {
  has_more: boolean;
  last_id: number | null;
}

function Articles() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [lastId, setLastId] = useState<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreNodeRef = useRef<HTMLDivElement | null>(null);
  const isIntersectingRef = useRef(false);

  // 最新の状態をrefで保持（Observer callback内から参照するため）
  const stateRef = useRef({ hasMore, isLoading, lastId });
  stateRef.current = { hasMore, isLoading, lastId };

  // fetchArticlesの最新版をrefで保持
  const fetchArticlesRef = useRef<(id?: number) => void>(() => {});

  const fetchArticles = async (id?: number) => {
    // 既存のリクエストをキャンセル
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setIsLoading(true);
    setError(null);
    const url = id ? `/articles/stream2?id=${id}` : "/articles/stream2";

    try {
      const response = await fetch(url, {
        signal: abortController.signal,
        headers: {
          "Accept": "text/event-stream",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is not readable");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let eventType = "";
        let eventData = "";

        for (const line of lines) {
          console.log("Received line:", line);
          if (line.startsWith("event:")) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            eventData = line.slice(5).trim();
          } else if (line === "" && eventType && eventData) {
            // イベント完了時に処理
            if (eventType === "article") {
              const article: Article = JSON.parse(eventData);
              setArticles((prev) => [...prev, article]);
            } else if (eventType === "complete") {
              const data: StreamCompleteData = JSON.parse(eventData);
              setHasMore(data.has_more);
              setLastId(data.last_id);
            }
            eventType = "";
            eventData = "";
          }
        }
      }

      setIsLoading(false);
      abortControllerRef.current = null;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setError("Connection error");
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  // 毎レンダリング時にfetchArticlesの最新版をrefに保存
  fetchArticlesRef.current = fetchArticles;

  // 初回読み込み
  useEffect(() => {
    fetchArticles();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  // callback refでDOM要素がマウントされた時点でObserverを設定
  const loadMoreRef = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    loadMoreNodeRef.current = node;

    if (node) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          isIntersectingRef.current = entries[0].isIntersecting;
          const { hasMore, isLoading, lastId } = stateRef.current;
          if (entries[0].isIntersecting && hasMore && !isLoading && lastId) {
            fetchArticlesRef.current(lastId);
          }
        },
        { threshold: 0.5 },
      );
      observerRef.current.observe(node);
    }
  }, []);

  // lastIdが設定された時点で、loadMore要素が見えていれば追加読み込み
  useEffect(() => {
    if (lastId && hasMore && !isLoading && isIntersectingRef.current) {
      fetchArticles(lastId);
    }
  }, [lastId, hasMore, isLoading]);

  return (
    <div className="articles">
      <h1>Articles</h1>
      {error && <p className="error">{error}</p>}
      <table style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Comment</th>
            <th>Created At</th>
          </tr>
        </thead>
        <tbody>
          {articles.map((article) => (
            <tr key={article.id} style={{ height: "100px" }}>
              <td style={{ border: "2px solid #DDD" }}>{article.id}</td>
              <td style={{ border: "2px solid #DDD" }}>{article.comment}</td>
              <td style={{ border: "2px solid #DDD" }}>
                {new Date(article.created_at).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div ref={loadMoreRef} style={{ height: "50px", margin: "20px 0" }}>
        {isLoading && <p>Loading... ({articles.length} articles loaded)</p>}
        {!hasMore && <p>All articles loaded ({articles.length} total)</p>}
      </div>
    </div>
  );
}

export default Articles;
