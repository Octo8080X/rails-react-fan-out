namespace :articles do
  desc "Add an article to a random user every 2 minutes"
  task add_periodically: :environment do
    loop do
      user = User.order("RANDOM()").first
      if user
        article = user.articles.create!(comment: Faker::Lorem.paragraph)
        puts "[#{Time.current}] Created article ##{article.id} for user '#{user.name}'"
      else
        puts "[#{Time.current}] No users found"
      end
      sleep 120 # 2 minutes
    end
  end

  desc "Add an article to a random user once"
  task add_once: :environment do
    user = User.order("RANDOM()").first
    if user
      article = user.articles.create!(comment: Faker::Lorem.paragraph)
      puts "[#{Time.current}] Created article ##{article.id} for user '#{user.name}'"
    else
      puts "[#{Time.current}] No users found"
    end
  end

  desc "Add multiple articles to random users"
  task :add_multiple, [:count] => :environment do |_t, args|
    count = (args[:count] || 5).to_i
    count.times do
      user = User.order("RANDOM()").first
      if user
        article = user.articles.create!(comment: Faker::Lorem.paragraph)
        puts "Created article ##{article.id} for user '#{user.name}'"
      end
    end
  end
end
