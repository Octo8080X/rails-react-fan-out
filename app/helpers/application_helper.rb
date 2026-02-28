module ApplicationHelper
  include Pagy::Frontend

  def vite_manifest
    @vite_manifest ||= begin
      manifest_path = Rails.root.join('public', 'assets', '.vite', 'manifest.json')
      if File.exist?(manifest_path)
        JSON.parse(File.read(manifest_path))
      else
        {}
      end
    end
  end

  def vite_javascript_tag(entry = 'src/main.tsx')
    return unless vite_manifest[entry]

    file = vite_manifest[entry]['file']
    javascript_include_tag("/assets/#{file}", type: 'module', defer: true)
  end

  def vite_stylesheet_tag(entry = 'src/main.tsx')
    return unless vite_manifest[entry]

    css_files = vite_manifest[entry]['css'] || []
    safe_join(css_files.map { |file| stylesheet_link_tag("/assets/#{file}") })
  end
end