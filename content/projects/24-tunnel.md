@@ project | tunnel | Build your own ngrok | 600 | mini | go | go-http
@@ summary
Make the app on your laptop reachable from the internet through a tunnel that you wrote yourself.
@@ stack
Go, net, yamux
@@ skills
TCP, connections inside a connection, copying streams, cleaning up
@@ body
You run something on `localhost:3000` and want to show it to a friend. Your router lets nobody in. But **you** can go out. So your laptop opens a connection to a small server, and visitors come in through it, backwards.

```diagram
= The laptop calls out first. Later, visitors use this open line in the other direction.
v: client | Visitor | 0,0
s: server | Your server / public | 1.4,0
c: worker | Tunnel client / on your laptop | 1.4,1
a: server | Your app / localhost:3000 | 0,1
v -> s: 2 request
c -> s: 1 open the line
s -> c: 3 pass on
c -> a: 4 ask
```

There's one line, but many visitors at the same time. So you need **multiplexing**: many independent streams inside a single connection. [yamux](https://github.com/hashicorp/yamux) does that for you. Later you can write a simple version yourself.

## The heart of every proxy

Copy in both directions until one side is done:

```go
func join(a, b net.Conn) {
	done := make(chan struct{}, 2)
	cp := func(dst, src net.Conn) { io.Copy(dst, src); done <- struct{}{} }
	go cp(a, b)
	go cp(b, a)
	<-done
	a.Close()
	b.Close()
	<-done
}
```

> A tunnel opens a door into your computer. Use a secret token from the start, forward only one port, and close it when you're done.
@@ milestones
## A simple proxy
- [ ] Listen on a port and pass each connection on to `localhost:3000`
- [ ] Copy in both directions, and close both sides properly
- [ ] Count the goroutines after 100 connections. Nothing may be left over
> Done when: you use your own app through the proxy and notice nothing.

## The tunnel
- [ ] The client connects to the server and proves itself with a token
- [ ] Open a yamux session, and one stream for each visitor
- [ ] Pass every stream on to the local app
- [ ] Test with both programs on your computer first, then with a rented server
> Done when: your phone, on mobile data, opens the app on your laptop.

## Make it last
- [ ] Reconnect by itself after a failure, with growing pauses
- [ ] Give each client a name, and choose the tunnel by the `Host` header
- [ ] Show each request in the terminal: method, path, status, time
- [ ] Return a friendly page if the laptop is offline
> Done when: you close the laptop, open it again, and the tunnel comes back.
@@ stretch
- HTTPS with automatic certificates from Let's Encrypt
- A page that shows past requests and can repeat one
- Write the multiplexing yourself: stream number, length, data
@@ judge
- What happens to the other visitors if one downloads a huge file slowly?
- Who could misuse your server, and what stops them?
