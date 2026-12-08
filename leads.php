<?php
declare(strict_types=1);

/**
 * Server-side proxy for the DigitalWolf Form Ingest API.
 * Avoids browser CORS issues and keeps X-API-Key on the server.
 */

header('Content-Type: application/json; charset=utf-8');

const FORM_API_URL = 'https://api.digitalwolf.co.in/api/v1/ingest/forms/frm_2dae6a22c45b9e59/submit';
const FORM_API_KEY = 'ik_435b8d2910d8411692d6589135ef4c77e4bc9e2cee4a78e1';

const ALLOWED_PROGRAMMES = [
    'Bachelor in Hotel Management',
    'Bachelor in Hospitality Management',
    'Bachelor in Culinary Management',
    'Masters / MBA in Hotel Management',
    'Masters / MBA in Hospitality Management',
    'Masters in Culinary Management',
    'Diploma in Hotel Management',
    'Diploma in Hospitality Management',
    'Diploma in Culinary Management',
];

function respond(int $statusCode, array $body): never
{
    http_response_code($statusCode);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function generateUuidV4(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
}

function normalizePhone(string $rawPhone): string
{
    return preg_replace('/\D+/', '', $rawPhone) ?? '';
}

function cleanString(mixed $value): string
{
    return is_string($value) ? trim($value) : '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['success' => false, 'message' => 'Method not allowed.']);
}

$rawBody = file_get_contents('php://input');
$input = is_string($rawBody) && $rawBody !== '' ? json_decode($rawBody, true) : $_POST;

if (!is_array($input)) {
    respond(400, ['success' => false, 'message' => 'Invalid JSON payload.']);
}

$dataInput = isset($input['data']) && is_array($input['data']) ? $input['data'] : $input;
$attrInput = isset($input['attribution']) && is_array($input['attribution']) ? $input['attribution'] : [];

$fullName = cleanString($dataInput['full_name'] ?? '');
$email = cleanString($dataInput['email'] ?? '');
$rawPhone = cleanString($dataInput['ph_no'] ?? '');
$location = cleanString($dataInput['location'] ?? '');
$programme = cleanString($dataInput['programme'] ?? '');

$phoneDigits = preg_replace('/\D+/', '', $rawPhone) ?? '';

if (mb_strlen($fullName) < 2) {
    respond(422, ['success' => false, 'message' => 'Please enter your full name (at least 2 characters).']);
}
if (strlen($phoneDigits) !== 10) {
    respond(422, ['success' => false, 'message' => 'Please enter a valid 10-digit mobile number.']);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['success' => false, 'message' => 'Please enter a valid email address.']);
}
if (mb_strlen($location) < 2) {
    respond(422, ['success' => false, 'message' => 'Please enter your location.']);
}
if (!in_array($programme, ALLOWED_PROGRAMMES, true)) {
    respond(422, ['success' => false, 'message' => 'Please select a valid programme.']);
}

$formData = [
    'full_name' => $fullName,
    'ph_no' => normalizePhone($rawPhone),
    'location' => $location,
    'programme' => $programme,
];
if ($email !== '') {
    $formData['email'] = $email;
}

$payload = [
    'version' => 1,
    'data' => $formData,
    'attribution' => [
        'utm_source' => cleanString($attrInput['utm_source'] ?? ''),
        'utm_medium' => cleanString($attrInput['utm_medium'] ?? ''),
        'utm_campaign' => cleanString($attrInput['utm_campaign'] ?? ''),
        'utm_term' => cleanString($attrInput['utm_term'] ?? ''),
        'utm_content' => cleanString($attrInput['utm_content'] ?? ''),
        'gclid' => cleanString($attrInput['gclid'] ?? ''),
        'fbclid' => cleanString($attrInput['fbclid'] ?? ''),
        'referrer' => cleanString($attrInput['referrer'] ?? ($_SERVER['HTTP_REFERER'] ?? '')),
        'landing_page' => cleanString($attrInput['landing_page'] ?? ''),
    ],
];

$jsonPayload = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if ($jsonPayload === false) {
    respond(500, ['success' => false, 'message' => 'Failed to encode submission payload.']);
}

$headers = [
    'Content-Type: application/json',
    'Accept: application/json',
    'X-API-Key: ' . FORM_API_KEY,
    'Idempotency-Key: ' . generateUuidV4(),
];

$statusCode = 0;
$responseBody = '';
$transportError = '';

if (function_exists('curl_init')) {
    $ch = curl_init(FORM_API_URL);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $jsonPayload,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_CONNECTTIMEOUT => 8,
    ]);
    $result = curl_exec($ch);
    if ($result === false) {
        $transportError = curl_error($ch);
    } else {
        $responseBody = $result;
    }
    $statusCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
} else {
    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => implode("\r\n", $headers),
            'content' => $jsonPayload,
            'timeout' => 15,
            'ignore_errors' => true,
        ],
    ]);
    $result = @file_get_contents(FORM_API_URL, false, $context);
    if ($result === false) {
        $transportError = 'Unable to reach admission server.';
    } else {
        $responseBody = $result;
    }
    $responseHeaders = function_exists('http_get_last_response_headers')
        ? (http_get_last_response_headers() ?? [])
        : [];
    if (isset($responseHeaders[0]) && preg_match('/HTTP\/\S+\s+(\d{3})/', $responseHeaders[0], $m)) {
        $statusCode = (int) $m[1];
    }
}

if ($transportError !== '') {
    respond(502, ['success' => false, 'message' => 'Unable to submit your enquiry right now. Please try again.']);
}

$decoded = json_decode($responseBody, true);
if ($statusCode >= 200 && $statusCode < 300) {
    respond(200, ['success' => true, 'result' => is_array($decoded) ? $decoded : $responseBody]);
}

$apiMessage = is_array($decoded)
    ? ($decoded['message'] ?? $decoded['error'] ?? 'Unable to submit your enquiry right now.')
    : 'Unable to submit your enquiry right now.';

respond($statusCode >= 400 ? $statusCode : 502, [
    'success' => false,
    'message' => is_string($apiMessage) ? $apiMessage : 'Unable to submit your enquiry right now.',
]);
