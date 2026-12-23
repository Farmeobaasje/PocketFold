// Answers the requests of the PocketFold window from the folder app\site. It only listens inside this computer,
// on a free port that Windows picks. The window always sees the same address: see Window.Start.
// The same answers as installer/server.ps1 and installer/server.py. Change them together.
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;

class Server
{
    public const string Host = "pocketfold.localhost";
    public readonly int Port;
    public readonly string Home;

    readonly TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
    readonly string publicFolder, privateFolder, csp;
    readonly Regex files;
    readonly Dictionary<string, object> types, answers;

    public Server(string app)
    {
        var conf = (Dictionary<string, object>)new JavaScriptSerializer().DeserializeObject(File.ReadAllText(Path.Combine(app, "local.json"), Encoding.UTF8));
        string site = Path.Combine(app, "site");
        Home = "/" + conf["base"] + "/";
        publicFolder = Path.Combine(site, "httpdocs", (string)conf["base"]);
        privateFolder = Path.Combine(site, ((string)conf["private"]).Replace('/', '\\'));
        csp = (string)conf["csp"];
        files = new Regex((string)conf["files"], RegexOptions.CultureInvariant);
        types = (Dictionary<string, object>)conf["types"];
        answers = (Dictionary<string, object>)conf["answers"];
        listener.Start();
        Port = ((IPEndPoint)listener.LocalEndpoint).Port;
        new Thread(Accept) { IsBackground = true }.Start();
    }

    void Accept()
    {
        while (true)
        {
            var client = listener.AcceptTcpClient();
            new Thread(delegate() { Serve(client); }) { IsBackground = true }.Start();
        }
    }

    void Serve(TcpClient client)
    {
        try
        {
            using (client)
            using (var stream = new BufferedStream(client.GetStream(), 65536))
            {
                client.NoDelay = true;
                while (true)
                {
                    string request = ReadLine(stream);
                    if (request == null) return;
                    string host = null, line;
                    long length = 0;
                    while ((line = ReadLine(stream)) != "")
                    {
                        if (line == null) return;
                        int colon = line.IndexOf(':');
                        if (colon < 0) return;
                        string name = line.Substring(0, colon), value = line.Substring(colon + 1).Trim();
                        if (name.Equals("Host", StringComparison.OrdinalIgnoreCase)) host = value;
                        if (name.Equals("Content-Length", StringComparison.OrdinalIgnoreCase) && !long.TryParse(value, out length)) return;
                    }
                    for (; length > 0; length--) if (stream.ReadByte() < 0) return;
                    string[] parts = request.Split(' ');
                    // Only for the PocketFold window, not for a website that found the port.
                    if (parts.Length != 3 || host != Host) return;
                    Answer(stream, parts[0] == "HEAD", new Uri("http://" + Host + parts[1]));
                    stream.Flush();
                }
            }
        }
        catch (IOException) { }
        catch (SocketException) { }
        catch (UriFormatException) { }
    }

    static string ReadLine(Stream stream)
    {
        var line = new StringBuilder();
        for (int b; (b = stream.ReadByte()) >= 0 && line.Length < 65536;)
        {
            if (b == '\n') return line.ToString().TrimEnd('\r');
            line.Append((char)b);
        }
        return null;
    }

    void Answer(Stream stream, bool head, Uri uri)
    {
        string path = Uri.UnescapeDataString(uri.AbsolutePath), file = null, type = null, headers = "";
        string name = path.StartsWith(Home, StringComparison.Ordinal) ? path.Substring(Home.Length) : "..";
        if (name == "" || name == "index.php") file = Path.Combine(privateFolder, "index.html");
        else if (name == "pf10/" || name == "pf10/index.php")
        {
            file = Path.Combine(privateFolder, "player10.html");
            headers = "Cross-Origin-Opener-Policy: same-origin\r\nCross-Origin-Embedder-Policy: require-corp\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: " + csp + "\r\n";
        }
        else if (name == "api.php")
        {
            string route = Query(uri, "route"), asked = Query(uri, "name");
            if (route == "page") file = Path.Combine(privateFolder, "index.html");
            else if (route != "file")
            {
                object answer;
                Send(stream, head, 200, "application/json; charset=utf-8", new MemoryStream(Encoding.UTF8.GetBytes(answers.TryGetValue(route, out answer) ? (string)answer : "{}")), "");
                return;
            }
            else if (files.IsMatch(asked)) file = Path.Combine(privateFolder, asked.Replace('/', '\\'));
        }
        else if (!Regex.IsMatch(name, @"\.\.|\\|:") && name.IndexOfAny(Path.GetInvalidPathChars()) < 0)
        {
            file = Path.Combine(publicFolder, name.Replace('/', '\\'));
            if (name.StartsWith("pf10/", StringComparison.Ordinal)) headers = "Cross-Origin-Resource-Policy: same-origin\r\n";
            // These were PHP files; the package holds their output.
            if (name.EndsWith(".php", StringComparison.Ordinal)) { type = "text/javascript; charset=utf-8"; headers += "Cross-Origin-Embedder-Policy: require-corp\r\n"; }
        }
        if (file == null || !File.Exists(file)) { Send(stream, head, 404, "text/plain", new MemoryStream(Encoding.ASCII.GetBytes("Not found")), ""); return; }
        object known;
        if (type == null) type = types.TryGetValue(Path.GetExtension(file).ToLowerInvariant(), out known) ? (string)known : "application/octet-stream";
        Send(stream, head, 200, type, new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.Read), headers);
    }

    static string Query(Uri uri, string key)
    {
        foreach (string pair in uri.Query.TrimStart('?').Split('&'))
            if (pair.StartsWith(key + "=", StringComparison.Ordinal)) return Uri.UnescapeDataString(pair.Substring(key.Length + 1).Replace('+', ' '));
        return "";
    }

    static void Send(Stream stream, bool head, int code, string type, Stream body, string headers)
    {
        using (body)
        {
            byte[] top = Encoding.ASCII.GetBytes("HTTP/1.1 " + (code == 200 ? "200 OK" : "404 Not Found") + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.Length
                + "\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\n" + headers + "\r\n");
            stream.Write(top, 0, top.Length);
            if (!head) body.CopyTo(stream);
        }
    }
}
