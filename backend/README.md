<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

<p align="center">
<a href="https://github.com/laravel/framework/actions"><img src="https://github.com/laravel/framework/workflows/tests/badge.svg" alt="Build Status"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/dt/laravel/framework" alt="Total Downloads"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/v/laravel/framework" alt="Latest Stable Version"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/l/laravel/framework" alt="License"></a>
</p>

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

In addition, [Laracasts](https://laracasts.com) contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

You can also watch bite-sized lessons with real-world projects on [Laravel Learn](https://laravel.com/learn), where you will be guided through building a Laravel application from scratch while learning PHP fundamentals.

## Agentic Development

Laravel's predictable structure and conventions make it ideal for AI coding agents like Claude Code, Cursor, and GitHub Copilot. Install [Laravel Boost](https://laravel.com/docs/ai) to supercharge your AI workflow:

```bash
composer require laravel/boost --dev

php artisan boost:install
```

Boost provides your agent 15+ tools and skills that help agents build Laravel applications while following best practices.

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).

## Berita Acara Sidak

The authenticated `GET`, `POST`, `PUT`, and `DELETE /api/field-inspections` endpoints manage field inspection records. Only superadmins and staff can use them; staff can access records they created and may link only reports assigned to them. Set `id_laporan` to a report ID to associate a record, or omit it for a standalone inspection.

Records include the inspection date, time, location, team members, encountered party and contact, findings, evidence, witnesses, violation level (`ringan`, `sedang`, or `berat`), and up to five JPG, PNG, WEBP, HEIC, or HEIF photos (10 MB each). HEIC/HEIF uploads are converted to JPEG before storage. This conversion requires the PHP Imagick extension and an ImageMagick build with the libheif delegate enabled. The API checks for both at runtime and returns a validation error explaining what is missing if they are unavailable; other supported formats continue to work.

List fields are arrays; photo uploads use the `foto_hasil[]` multipart field. On updates, `foto_hasil_hapus` is an array of existing photo indexes to remove; the server validates each index, preserves the remaining photos, and limits the final total to five. Photos are kept on Laravel's private `local` disk and served only through the authenticated `/api/field-inspections/{inspection}/photos/{photo}` endpoint.

To verify a backend runtime has the required HEIC support, run `php -m` and confirm `imagick` is listed, then run `php -r "var_export(Imagick::queryFormats('HEIC'));"` and confirm the result is not empty. Install an Imagick build matching the PHP version, thread-safety mode, architecture, and compiler in use; install ImageMagick with its libheif delegate; then restart the PHP web server. The PHP runtime serving web requests must have the same extension and delegate support as the CLI runtime used for these checks.

Apply the database migration with `php artisan migrate`.
