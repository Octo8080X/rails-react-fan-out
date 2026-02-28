class AddArticleJob < ApplicationJob
  queue_as :default

  def perform
    p "AddArticleJob is running at #{Time.current}"

    users = User.order("RANDOM()").limit(300)
    return unless users.any?

    current_user = User.first # テストとして1人目のユーザーをログインユーザーとして取り扱う。

    users.each do |user|
      Article.create!({
        user_id: user.id,
        comment: Faker::Lorem.paragraph,
      })
      timeline_key = "timeline:#{current_user.id}"
      
      if Follow.exists?(follower_id: current_user.id, following_id: user.id)
        REDIS.pipelined do |pipeline|
          user.articles.find_each do |article|
            pipeline.zadd(timeline_key, article.id, article.id)
          end

          pipeline.zremrangebyrank(timeline_key, 0, -501) # 最新500件を残す
        end
      end
    end
  rescue => e
    Rails.logger.error "[AddArticleJob] Error: #{e.message}"
  end
end
