#!/bin/bash
set -e

echo "=== Setting up Rails application ==="

# Install dependencies
bundle install

# Create new Rails app if not exists
if [ ! -f "config/application.rb" ]; then
  echo "Creating new Rails application..."
  rails new . --skip-git --skip-test --skip-system-test --skip-action-mailer --skip-action-mailbox --skip-action-text --skip-active-job --skip-action-cable --skip-hotwire --skip-jbuilder --force
fi

# Generate User model
echo "Generating User model..."
rails generate model User name:string --force

# Generate Article model
echo "Generating Article model..."
rails generate model Article comment:text user:references --force

# Run migrations
echo "Running migrations..."
rails db:migrate

echo "=== Setup complete ==="
