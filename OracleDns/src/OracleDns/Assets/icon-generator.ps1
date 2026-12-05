<#
.SYNOPSIS
    Generates Assets\oracle.ico (multi-size 16/32/48/256 PNG-in-ICO) using System.Drawing
    with the geometric split-orbital Oracle prism emblem.
#>
param(
    [string]$OutputPath = "$PSScriptRoot\oracle.ico"
)

Add-Type -AssemblyName System.Drawing

function New-OracleBitmap([int]$Size) {
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $pad = [float]($Size * 0.055)
    $rectSize = [float]($Size - ($pad * 2))
    $radius = [float]($Size * 0.235)

    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $path.AddArc($pad, $pad, $d, $d, 180, 90)
    $path.AddArc($pad + $rectSize - $d, $pad, $d, $d, 270, 90)
    $path.AddArc($pad + $rectSize - $d, $pad + $rectSize - $d, $d, $d, 0, 90)
    $path.AddArc($pad, $pad + $rectSize - $d, $d, $d, 90, 90)
    $path.CloseFigure()

    $bgRect = New-Object System.Drawing.RectangleF($pad, $pad, $rectSize, $rectSize)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $bgRect,
        [System.Drawing.Color]::FromArgb(255, 26, 34, 50),
        [System.Drawing.Color]::FromArgb(255, 11, 14, 20),
        45.0
    )
    $g.FillPath($bgBrush, $path)

    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 38, 48, 68), [Math]::Max(1.0, [float]($Size * 0.025)))
    $g.DrawPath($borderPen, $path)

    $cx = [float]($Size / 2.0)
    $cy = [float]($Size / 2.0)

    # Outer split orbital arcs (cyan -> emerald)
    $arcR = [float]($Size * 0.295)
    $arcRect = New-Object System.Drawing.RectangleF($cx - $arcR, $cy - $arcR, $arcR * 2, $arcR * 2)
    $arcBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $arcRect,
        [System.Drawing.Color]::FromArgb(255, 56, 189, 248),
        [System.Drawing.Color]::FromArgb(255, 52, 211, 153),
        45.0
    )
    $arcPen = New-Object System.Drawing.Pen($arcBrush, [Math]::Max(1.5, [float]($Size * 0.052)))
    $arcPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $arcPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

    $g.DrawArc($arcPen, $arcRect, 215, 110)
    $g.DrawArc($arcPen, $arcRect, 35, 110)

    # Subtle inner aperture ring
    $innerR = [float]($Size * 0.172)
    $innerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 56, 189, 248), [Math]::Max(1.0, [float]($Size * 0.016)))
    $g.DrawEllipse($innerPen, $cx - $innerR, $cy - $innerR, $innerR * 2, $innerR * 2)

    # Faceted geometric prism diamond core
    $coreR = [float]($Size * 0.125)
    $diamond = @(
        (New-Object System.Drawing.PointF($cx, $cy - $coreR)),
        (New-Object System.Drawing.PointF($cx + $coreR, $cy)),
        (New-Object System.Drawing.PointF($cx, $cy + $coreR)),
        (New-Object System.Drawing.PointF($cx - $coreR, $cy))
    )
    $coreRect = New-Object System.Drawing.RectangleF($cx - $coreR, $cy - $coreR, $coreR * 2, $coreR * 2)
    $coreBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $coreRect,
        [System.Drawing.Color]::FromArgb(255, 224, 242, 254),
        [System.Drawing.Color]::FromArgb(255, 52, 211, 153),
        45.0
    )
    $g.FillPolygon($coreBrush, $diamond)

    # Dark center pupil cutout
    $dotR = [float]($Size * 0.032)
    $dotBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 11, 14, 20))
    $g.FillEllipse($dotBrush, $cx - $dotR, $cy - $dotR, $dotR * 2, $dotR * 2)

    $dotBrush.Dispose()
    $coreBrush.Dispose()
    $innerPen.Dispose()
    $arcPen.Dispose()
    $arcBrush.Dispose()
    $borderPen.Dispose()
    $bgBrush.Dispose()
    $path.Dispose()
    $g.Dispose()
    return $bmp
}

$sizes = @(16, 32, 48, 256)
$pngStreams = @()
foreach ($s in $sizes) {
    $bmp = New-OracleBitmap $s
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngStreams += ,$ms.ToArray()
    $ms.Dispose()
    $bmp.Dispose()
}

$fs = [System.IO.File]::Open($OutputPath, [System.IO.FileMode]::Create)
$bw = New-Object System.IO.BinaryWriter($fs)
# ICONDIR header
$bw.Write([uint16]0)
$bw.Write([uint16]1)
$bw.Write([uint16]$sizes.Count)

$offset = 6 + (16 * $sizes.Count)
for ($i = 0; $i -lt $sizes.Count; $i++) {
    $sz = $sizes[$i]
    $data = $pngStreams[$i]
    $bw.Write([byte]($sz -band 0xFF))
    $bw.Write([byte]($sz -band 0xFF))
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]32)
    $bw.Write([uint32]$data.Length)
    $bw.Write([uint32]$offset)
    $offset += $data.Length
}
foreach ($data in $pngStreams) {
    $bw.Write($data)
}
$bw.Dispose()
$fs.Dispose()
Write-Host "Generated $OutputPath"
