class ArticlesController < ApplicationController
  before_action :set_current_user

  def index
    start_time = Process.clock_gettime(Process::CLOCK_MONOTONIC)

    page = params[:page].to_i
    page = 1 if page < 1
    per_page = 20

    # Redisから(per_page + 1)件取得してhas_next_pageを判定
    ids = REDIS.zrevrange("timeline:#{@current_user.id}", (page - 1) * per_page, page * per_page).map(&:to_i)

    has_next_page = ids.size > per_page
    ids = ids.first(per_page)

    # Redisの順序を維持するためindex_byを使用
    articles_by_id = Article.where(id: ids).includes(:user).index_by(&:id)
    articles = ids.map { |id| articles_by_id[id] }.compact
    articles_hash = articles.map { |a| { id: a.id, comment: a.comment, created_at: a.created_at, user_name: a.user.name } }

    total_time = ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - start_time) * 1000).round(2)

    REDIS.lpush("1-fan-out_timeline_load_times", total_time)
    REDIS.ltrim("1-fan-out_timeline_load_times", 0, 99) # 最新100件
    times = REDIS.lrange("1-fan-out_timeline_load_times", 0, -1).map(&:to_f)
    
#    following_ids = @current_user.following.pluck(:id)
#    articles = Article.includes(:user).where(user_id: following_ids).order(created_at: :desc).limit(per_page + 1).offset((page - 1) * per_page) 
#
#    has_next_page = articles.size > per_page
#
#    articles_hash = articles.limit(per_page).map { |a| { id: a.id, comment: a.comment, created_at: a.created_at, user_name: a.user.name } }
#
#    total_time = ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - start_time) * 1000).round(2)
#
#    REDIS.lpush("honesty_query_timeline_load_times", total_time)
#    REDIS.ltrim("honesty_query_timeline_load_times", 0, 99) # 最新100件
#    times = REDIS.lrange("honesty_query_timeline_load_times", 0, -1).map(&:to_f)
    
    avg_time = (times.sum / times.size).round(2)
    max_time = times.max.round(2)
    min_time = times.min.round(2)
    p "[ArticlesController#index] 件数: #{times.size}, Avg: #{avg_time}ms, Max: #{max_time}ms, Min: #{min_time}ms"


    render json: {
      articles: articles_hash,
      has_next_page: has_next_page,
      next_page: has_next_page ? page + 1 : nil
    }
  end

  private

  def set_current_user
    @current_user = User.first
  end
end
