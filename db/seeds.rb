# This file should ensure the existence of records required to run the application in every environment (production,
# development, test). The code here should be idempotent so that it can be executed at any point in every environment.
# The data can then be loaded with the bin/rails db:seed command (or created alongside the database with db:setup).

puts "Creating 200 users..."

200.times do |i|
  user = User.find_or_create_by!(name: Faker::Name.unique.name)
  
  # 各ユーザーに10〜40件の投稿をまとめてinsert
  article_count = rand(10..40)
  now = Time.current
  articles_data = article_count.times.map do
    {
      user_id: user.id,
      comment: Faker::Lorem.paragraph(sentence_count: rand(2..5)),
      created_at: now,
      updated_at: now
    }
  end
  Article.insert_all(articles_data)
  
  print "." if (i + 1) % 10 == 0
end

puts "\nCreated #{User.count} users with #{Article.count} articles."
