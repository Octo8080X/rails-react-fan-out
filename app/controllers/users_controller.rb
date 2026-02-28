class UsersController < ApplicationController
  before_action :set_current_user

  def index
    @pagy, @users = pagy(User.where.not(id: @current_user.id).order(:name))
  end

  def show
    @user = User.includes(:articles, :followers, :following).find(params[:id])
    @articles = @user.articles.order(created_at: :desc)
  end

  def follow
    user = User.find(params[:id])
    @current_user.follow(user)

    UpdateFollowTimelineJob.perform_later(@current_user.id, user.id)

    redirect_to users_path, notice: "#{user.name}をフォローしました"
  end

  def unfollow
    user = User.find(params[:id])
    @current_user.unfollow(user)
    UpdateUnfollowTimelineJob.perform_later(@current_user.id, user.id)
    redirect_to users_path, notice: "#{user.name}のフォローを解除しました"
  end

  private

  def set_current_user
    # 仮想的なログインユーザーとして最初のUserを使用
    @current_user = User.first
  end
end
