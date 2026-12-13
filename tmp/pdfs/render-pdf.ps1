$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime]
function Wait-Result($Operation, $ResultType) {
    $method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
    $task = $method.MakeGenericMethod($ResultType).Invoke($null, @($Operation))
    $task.GetAwaiter().GetResult()
}
function Wait-Action($Operation) {
    $method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and -not $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' } | Select-Object -First 1
    $task = $method.Invoke($null, @($Operation))
    $task.GetAwaiter().GetResult()
}
$source = Wait-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync('C:\bank\output\pdf\hinata-bank-beginner-guide.pdf')) ([Windows.Storage.StorageFile])
$document = Wait-Result ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($source)) ([Windows.Data.Pdf.PdfDocument])
Write-Output "Rendering $($document.PageCount) PDF pages"
$contact = New-Object System.Drawing.Bitmap(1000, 1420)
$graphics = [System.Drawing.Graphics]::FromImage($contact)
$graphics.Clear([System.Drawing.Color]::LightGray)
for ($pageIndex = 0; $pageIndex -lt $document.PageCount; $pageIndex++) {
    $page = $document.GetPage($pageIndex)
    $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
    Wait-Action ($page.RenderToStreamAsync($stream))
    $stream.Seek(0)
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $null = Wait-Result ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
    $bytes = New-Object byte[] ([int]$stream.Size)
    $reader.ReadBytes($bytes)
    $imagePath = "C:\bank\tmp\pdfs\page-$($pageIndex + 1).png"
    [System.IO.File]::WriteAllBytes($imagePath, $bytes)
    $bitmap = [System.Drawing.Image]::FromFile($imagePath)
    $graphics.DrawImage($bitmap, [int](($pageIndex % 4) * 250), [int]([math]::Floor($pageIndex / 4) * 355), 245, 347)
    $bitmap.Dispose()
    $reader.Dispose()
    $stream.Dispose()
    $page.Dispose()
}
$contact.Save('C:\bank\tmp\pdfs\contact.png', [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$contact.Dispose()
