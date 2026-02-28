class UpdateUnfollowTimelineJob < ApplicationJob
  queue_as :default

  def perform(follower_id, unfollowed_user_id)
    timeline_key = "timeline:#{follower_id}"
    user = User.find(unfollowed_user_id)

    # フォロー解除されたユーザーの記事をタイムラインから削除
    # タイムラインに500件のデータを保持するため、
    # 特定ユーザーの投稿をタイムラインから削除するとき直近500件を削除すれば十分
    article_ids = user.articles.last(500).pluck(:id)
    
    if article_ids.any?
      REDIS.pipelined do |pipeline|
        article_ids.each do |article_id|
          pipeline.zrem(timeline_key, article_id)
        end
      end
    end
  end
end
