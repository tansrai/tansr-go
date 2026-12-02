package session

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/tansrai/tansr-go/api"
)

func TestPendingReplayMetaReplayAndDiscard(t *testing.T) {
	var seen []string
	var replayBody string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		seen = append(seen, r.Method+" "+r.URL.Path)
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("tansr-contract", api.Contract)
		w.Header().Set("tansr-manifest-revision", "28")
		w.Header().Set("tansr-domain", "session")
		w.Header().Set("tansr-schema-hash", "none")
		switch r.Method + " " + r.URL.Path {
		case "GET /api/sessions/s-1":
			w.WriteHeader(200)
			_, _ = w.Write([]byte(`{"sessionId":"s-1","endUserId":"u-1","status":"idle","live":true,"lastSeq":7,"createdAt":"2026-12-02T00:00:00.000Z","lastActivityAt":"2026-12-02T00:01:00.000Z","pendingReplay":{"status":"replay_required","turn":2,"controlState":"usage_limit_reached","dimension":"output","cutoffPhase":"mid_stream","hasExecutedTools":true,"executedTools":[{"callId":"c-1","name":"send_email","readOnly":false}],"recordedAt":"2026-12-02T00:01:00.000Z"}}`))
		case "POST /api/sessions/s-1/replay-pending-turn":
			b, _ := io.ReadAll(r.Body)
			replayBody = string(b)
			w.WriteHeader(202)
			_, _ = w.Write([]byte(`{"sessionId":"s-1","accepted":true,"turn":3}`))
		case "DELETE /api/sessions/s-1/pending-replay":
			w.WriteHeader(200)
			_, _ = w.Write([]byte(`{"sessionId":"s-1","discarded":true}`))
		default:
			t.Errorf("unexpected %s %s", r.Method, r.URL.Path)
			w.WriteHeader(404)
		}
	}))
	defer srv.Close()

	transport, err := api.New(api.Options{
		BaseURL:       srv.URL,
		SessionFamily: "sdk1",
		EventEnvelope: true,
		Token:         "tok-1",
	})
	if err != nil {
		t.Fatal(err)
	}
	client, err := New(transport)
	if err != nil {
		t.Fatal(err)
	}
	sess, err := client.Attach(context.Background(), "s-1")
	if err != nil {
		t.Fatal(err)
	}
	meta, err := sess.Meta(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	var pr map[string]any
	if err := json.Unmarshal(meta.PendingReplay, &pr); err != nil {
		t.Fatalf("unmarshal pendingReplay: %v", err)
	}
	if pr["status"] != "replay_required" || pr["controlState"] != "usage_limit_reached" {
		t.Fatalf("unexpected pendingReplay: %#v", pr)
	}

	replayed, err := sess.ReplayPendingTurn(context.Background(), true, WriteOptions{})
	if err != nil {
		t.Fatal(err)
	}
	if !replayed.Accepted || replayed.Turn != 3 || replayed.SessionID != "s-1" {
		t.Fatalf("unexpected replay result: %+v", replayed)
	}
	if replayBody != `{"acknowledgeSideEffects":true}` {
		t.Fatalf("unexpected replay body: %s", replayBody)
	}

	discarded, err := sess.DiscardPendingReplay(context.Background(), WriteOptions{})
	if err != nil {
		t.Fatal(err)
	}
	if !discarded.Discarded || discarded.SessionID != "s-1" {
		t.Fatalf("unexpected discard result: %+v", discarded)
	}
}
