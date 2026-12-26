# Serves this folder at http://localhost:7870 (this computer only)
param([int]$Port = 7870, [switch]$NoOpen)
$root = [IO.Path]::GetFullPath($PSScriptRoot)
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json'; '.txt'='text/plain; charset=utf-8'; '.mp3'='audio/mpeg' }
$l = New-Object Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
try { $l.Start() } catch { Write-Host "Already running, or port $Port is in use."; if (-not $NoOpen) { Start-Process "http://localhost:$Port/" }; exit }
Write-Host "Open http://localhost:$Port/  -  close this window to stop."
if (-not $NoOpen) { Start-Process "http://localhost:$Port/" }
while ($l.IsListening) {
  $c = $l.GetContext()
  try {
    $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    if ($p -eq '') { $p = 'index.html' }
    $f = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $p))
    if ($f.StartsWith($root + [IO.Path]::DirectorySeparatorChar) -and [IO.File]::Exists($f)) {
      $t = $types[[IO.Path]::GetExtension($f).ToLower()]; if (-not $t) { $t = 'application/octet-stream' }
      $c.Response.ContentType = $t
      $c.Response.Headers.Add('Cache-Control', 'no-cache')
      $s = [IO.File]::OpenRead($f)
      try { $c.Response.ContentLength64 = $s.Length; $s.CopyTo($c.Response.OutputStream) } finally { $s.Close() }
    } else { $c.Response.StatusCode = 404 }
  } catch { } finally { try { $c.Response.Close() } catch { } }
}
