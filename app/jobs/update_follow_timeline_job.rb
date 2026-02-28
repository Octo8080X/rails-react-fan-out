class UpdateFollowTimelineJob < ApplicationJob
  queue_as :default

  def perform(follower_id, followed_user_id)
    timeline_key = "timeline:#{follower_id}"
    user = User.find(followed_user_id)

    REDIS.pipelined do |pipeline|
      user.articles.find_each do |article|
        pipeline.zadd(timeline_key, article.id, article.id)
      end

      pipeline.zremrangebyrank(timeline_key, 0, -501) # 最新500件を残す
    end
  end
end
