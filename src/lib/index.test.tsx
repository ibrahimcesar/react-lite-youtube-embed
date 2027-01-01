import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import "@testing-library/jest-dom";
import { vi } from "vitest";
import LiteYouTubeEmbed, { PlayerError, PlayerState } from "./index";
import { imgResolution } from "./useYoutubeThumbnail";

describe("LiteYouTubeEmbed", () => {
  const defaultProps = {
    id: "dQw4w9WgXcQ",
    title: "Rick Astley - Never Gonna Give You Up",
  };

  test("renders with default props", () => {
    const { container } = render(<LiteYouTubeEmbed {...defaultProps} />);

    // Check if the component renders with the correct title as data attribute
    const article = container.querySelector("article");
    expect(article).toHaveAttribute("data-title", defaultProps.title);

    // Check if the play button is rendered
    const playButton = screen.getByRole("button");
    expect(playButton).toBeInTheDocument();
    expect(playButton).toHaveAttribute(
      "aria-label",
      `Watch ${defaultProps.title}`
    );

    // Check if iframe is not rendered initially
    const iframe = screen.queryByTitle(defaultProps.title);
    expect(iframe).not.toBeInTheDocument();
  });

  test("loads iframe when clicked", () => {
    const { container } = render(<LiteYouTubeEmbed {...defaultProps} />);

    // Click the play button
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Check if iframe is rendered after click
    const iframe = container.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining(defaultProps.id)
    );
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining("autoplay=1")
    );
  });

  test("preconnects when hovered", () => {
    const { container } = render(<LiteYouTubeEmbed {...defaultProps} />);

    // Hover over the container
    const article = container.querySelector("article");
    expect(article).not.toBeNull();
    if (article) {
      fireEvent.pointerOver(article);

      // Check if preconnect links are added
      const preconnectLinks = document.querySelectorAll(
        'link[rel="preconnect"]'
      );
      expect(preconnectLinks.length).toBeGreaterThan(0);

      // Check if YouTube domain is preconnected
      const ytPreconnect = document.querySelector(
        'link[rel="preconnect"][href="https://www.youtube-nocookie.com"]'
      );
      expect(ytPreconnect).toBeInTheDocument();
    }
  });

  test("switches poster resolution without remounting the player", () => {
    const { container, rerender } = render(
      <LiteYouTubeEmbed {...defaultProps} poster="hqdefault" />
    );
    const player = container.querySelector("article");
    rerender(<LiteYouTubeEmbed {...defaultProps} poster="maxresdefault" />);
    expect(player?.style.backgroundImage).toContain("maxresdefault.jpg");

    rerender(<LiteYouTubeEmbed {...defaultProps} poster="hqdefault" />);
    expect(container.querySelector("article")).toBe(player);
    expect(player?.style.backgroundImage).toContain("hqdefault.jpg");
  });

  test("only probes a dynamic poster and stops when a thumbnail is supplied", () => {
    const probe = vi.spyOn(HTMLImageElement.prototype, "src", "set");
    const props = { ...defaultProps, poster: "maxresdefault" as const };
    const thumbnail = "https://example.com/poster.jpg";
    try {
      const { container, rerender } = render(
        <LiteYouTubeEmbed {...props} playlist />
      );
      expect(probe).not.toHaveBeenCalled();
      rerender(<LiteYouTubeEmbed {...props} />);
      expect(probe).toHaveBeenCalledTimes(1);

      const image = probe.mock.contexts[0];
      fireEvent.error(image);
      const player = container.querySelector("article");
      expect(player?.style.backgroundImage).toContain("hqdefault.jpg");

      rerender(<LiteYouTubeEmbed {...props} thumbnail={thumbnail} />);
      expect(image.onload).toBeNull();
      expect(image.onerror).toBeNull();
      expect(probe).toHaveBeenCalledTimes(1);
      expect(player?.style.backgroundImage).toContain(thumbnail);
    } finally {
      probe.mockRestore();
    }
  });

  test("renders with custom poster resolution", () => {
    const customProps = {
      ...defaultProps,
      poster: "maxresdefault" as imgResolution,
    };

    const { container } = render(<LiteYouTubeEmbed {...customProps} />);

    // Check if the background image URL contains the custom resolution
    const article = container.querySelector("article");
    expect(article).toHaveStyle({
      backgroundImage: expect.stringContaining("maxresdefault.jpg"),
    });
  });

  test("renders with webp format", () => {
    const webpProps = {
      ...defaultProps,
      webp: true,
    };

    const { container } = render(<LiteYouTubeEmbed {...webpProps} />);

    // Check if the background image URL uses webp format
    const article = container.querySelector("article");
    expect(article).toHaveStyle({
      backgroundImage: expect.stringContaining(".webp"),
    });
  });

  test("renders with custom thumbnail", () => {
    const customThumbnailProps = {
      ...defaultProps,
      thumbnail: "https://example.com/custom-thumbnail.jpg",
    };

    const { container } = render(
      <LiteYouTubeEmbed {...customThumbnailProps} />
    );

    // Check if the background image URL is the custom thumbnail
    const article = container.querySelector("article");
    expect(article).toHaveStyle({
      backgroundImage: "url(https://example.com/custom-thumbnail.jpg)",
    });
  });

  test("renders with custom classes", () => {
    const customClassProps = {
      ...defaultProps,
      wrapperClass: "custom-wrapper",
      playerClass: "custom-player",
      iframeClass: "custom-iframe",
      activatedClass: "custom-activated",
    };

    const { container } = render(<LiteYouTubeEmbed {...customClassProps} />);

    // Check if custom wrapper class is applied
    const wrapper = container.querySelector(".custom-wrapper");
    expect(wrapper).not.toBeNull();

    // Check if custom player class is applied
    const player = container.querySelector(".custom-player");
    expect(player).not.toBeNull();

    if (player) {
      // Click to load iframe
      fireEvent.click(player);

      // Check if custom iframe class is applied
      const iframe = container.querySelector(".custom-iframe");
      expect(iframe).not.toBeNull();

      // Check if activated class is applied after click
      expect(wrapper).toHaveClass("custom-activated");
    }
  });

  test("renders with custom aspect ratio", () => {
    const aspectRatioProps = {
      ...defaultProps,
      aspectHeight: 4,
      aspectWidth: 3,
    };

    const { container } = render(<LiteYouTubeEmbed {...aspectRatioProps} />);

    // Check if custom aspect ratio is applied
    const article = container.querySelector("article");
    expect(article).toHaveStyle({
      "--aspect-ratio": "133.33333333333331%",
    });
  });

  test("renders with adNetwork enabled", () => {
    const { container } = render(
      <LiteYouTubeEmbed {...defaultProps} adNetwork />
    );

    // Trigger preconnect
    const article = container.querySelector("article");
    expect(article).not.toBeNull();
    if (article) {
      fireEvent.pointerOver(article);

      // Check if ad network domains are preconnected
      const doubleClickPreconnect = document.querySelector(
        'link[rel="preconnect"][href="https://static.doubleclick.net"]'
      );
      expect(doubleClickPreconnect).toBeInTheDocument();

      const googleAdsPreconnect = document.querySelector(
        'link[rel="preconnect"][href="https://googleads.g.doubleclick.net"]'
      );
      expect(googleAdsPreconnect).toBeInTheDocument();
    }
  });

  test("renders with playlist mode", () => {
    const playlistProps = {
      ...defaultProps,
      playlist: true,
      playlistCoverId: "dQw4w9WgXcQ",
    };

    render(<LiteYouTubeEmbed {...playlistProps} />);

    // Click to load iframe
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Check if iframe src contains videoseries
    const iframe = screen.getByTitle(playlistProps.title);
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining("videoseries")
    );
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining("list=dQw4w9WgXcQ")
    );
  });

  test("renders with always load iframe", () => {
    render(<LiteYouTubeEmbed {...defaultProps} alwaysLoadIframe />);

    // Check if iframe is rendered initially without clicking
    const iframe = screen.getByTitle(defaultProps.title);
    expect(iframe).toBeInTheDocument();

    // Check that autoplay is not set when alwaysLoadIframe is true
    expect(iframe).toHaveAttribute(
      "src",
      expect.not.stringContaining("autoplay=1")
    );
  });

  test("calls onIframeAdded callback when iframe is added", () => {
    const onIframeAdded = vi.fn();
    render(
      <LiteYouTubeEmbed {...defaultProps} onIframeAdded={onIframeAdded} />
    );

    // Click to load iframe
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Check if callback was called
    expect(onIframeAdded).toHaveBeenCalledTimes(1);
  });

  test("renders with custom container element", () => {
    const { container } = render(
      <LiteYouTubeEmbed {...defaultProps} containerElement="section" />
    );

    // Check if section element is used instead of default article
    const section = container.querySelector("section");
    expect(section).toBeInTheDocument();
  });

  test("renders with custom style", () => {
    const customStyle = {
      border: "2px solid red",
      borderRadius: "10px",
    };

    const { container } = render(
      <LiteYouTubeEmbed {...defaultProps} style={customStyle} />
    );

    // Check if custom styles are applied
    const article = container.querySelector("article");
    const styleAttr = article?.getAttribute("style");
    expect(styleAttr).toContain("border: 2px solid red");
    expect(styleAttr).toContain("border-radius: 10px");
  });

  test("renders with muted parameter", () => {
    render(<LiteYouTubeEmbed {...defaultProps} muted />);

    // Click to load iframe
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Check if iframe src contains mute=1
    const iframe = screen.getByTitle(defaultProps.title);
    expect(iframe).toHaveAttribute("src", expect.stringContaining("mute=1"));
  });

  test("renders with enableJsApi parameter", () => {
    render(<LiteYouTubeEmbed {...defaultProps} enableJsApi />);

    // Click to load iframe
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Check if iframe src contains enablejsapi=1
    const iframe = screen.getByTitle(defaultProps.title);
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining("enablejsapi=1")
    );
  });

  test("renders with cookie parameter", () => {
    render(<LiteYouTubeEmbed {...defaultProps} cookie />);

    // Click to load iframe
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Check if iframe src uses youtube.com instead of youtube-nocookie.com
    const iframe = screen.getByTitle(defaultProps.title);
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining("https://www.youtube.com/embed/")
    );
  });

  test("renders with noCookie parameter", () => {
    render(<LiteYouTubeEmbed {...defaultProps} noCookie />);

    // Click to load iframe
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Check if iframe src uses youtube-nocookie.com
    const iframe = screen.getByTitle(defaultProps.title);
    expect(iframe).toHaveAttribute(
      "src",
      expect.stringContaining("https://www.youtube-nocookie.com/embed/")
    );
  });

  test("renders with custom announce text", () => {
    render(<LiteYouTubeEmbed {...defaultProps} announce="Play" />);

    // Check if play button has custom announce text
    const playButton = screen.getByRole("button");
    expect(playButton).toHaveAttribute(
      "aria-label",
      `Play ${defaultProps.title}`
    );
  });

  test("forwards ref to iframe element", () => {
    const ref = React.createRef<HTMLIFrameElement>();
    render(<LiteYouTubeEmbed {...defaultProps} ref={ref} />);

    // Initially ref should be null as iframe is not rendered
    expect(ref.current).toBeNull();

    // Click to load iframe
    const playButton = screen.getByRole("button");
    fireEvent.click(playButton);

    // Now ref should point to iframe
    expect(ref.current).not.toBeNull();
    expect(ref.current!.tagName).toBe("IFRAME");
  });

  test("hides play button after activation when hideButtonOnActivate is true", () => {
    render(<LiteYouTubeEmbed {...defaultProps} hideButtonOnActivate />);

    // Button exists initially
    const playButton = screen.getByRole("button");
    expect(playButton).toBeInTheDocument();

    // Click to activate
    fireEvent.click(playButton);

    // Button should be removed
    const removedButton = screen.queryByRole("button");
    expect(removedButton).not.toBeInTheDocument();

    // Iframe should be present
    const iframe = screen.getByTitle(defaultProps.title);
    expect(iframe).toBeInTheDocument();
  });

  describe("Lazy loading", () => {
    test("renders with background-image by default (no lazy loading)", () => {
      const { container } = render(<LiteYouTubeEmbed {...defaultProps} />);

      // Should use background-image
      const article = container.querySelector("article");
      expect(article).toHaveStyle({
        backgroundImage: expect.stringContaining("i.ytimg.com"),
      });

      // Should NOT have img tag
      const thumbnail = container.querySelector(".lty-thumbnail");
      expect(thumbnail).not.toBeInTheDocument();

      // Should have preload link
      const preloadLink = document.querySelector('link[as="image"]');
      expect(preloadLink).toBeInTheDocument();
    });

    test("renders with img tag when lazyLoad is true", () => {
      const { container } = render(
        <LiteYouTubeEmbed {...defaultProps} lazyLoad />
      );

      // Should NOT use background-image
      const article = container.querySelector("article");
      const styleAttr = article?.getAttribute("style");
      expect(styleAttr).not.toContain("backgroundImage");

      // Should have img tag with loading="lazy"
      const thumbnail = container.querySelector(".lty-thumbnail");
      expect(thumbnail).toBeInTheDocument();
      expect(thumbnail).toHaveAttribute("loading", "lazy");
      expect(thumbnail).toHaveAttribute(
        "src",
        expect.stringContaining("i.ytimg.com")
      );
      expect(thumbnail).toHaveAttribute(
        "alt",
        `${defaultProps.title} - YouTube thumbnail`
      );

      // Should NOT have preload link
      const preloadLink = document.querySelector('link[as="image"]');
      expect(preloadLink).not.toBeInTheDocument();
    });

    test("removes img tag after iframe is loaded", () => {
      const { container } = render(
        <LiteYouTubeEmbed {...defaultProps} lazyLoad />
      );

      // Initially should have img tag
      let thumbnail = container.querySelector(".lty-thumbnail");
      expect(thumbnail).toBeInTheDocument();

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Img tag should be removed after iframe loads
      thumbnail = container.querySelector(".lty-thumbnail");
      expect(thumbnail).not.toBeInTheDocument();

      // Iframe should be present
      const iframe = container.querySelector("iframe");
      expect(iframe).toBeInTheDocument();
    });

    test("works with custom thumbnail and lazy loading", () => {
      const customThumbnail = "https://example.com/custom.jpg";
      const { container } = render(
        <LiteYouTubeEmbed
          {...defaultProps}
          lazyLoad
          thumbnail={customThumbnail}
        />
      );

      // Should use custom thumbnail URL
      const thumbnail = container.querySelector(".lty-thumbnail");
      expect(thumbnail).toHaveAttribute("src", customThumbnail);
    });

    test("works with webp format and lazy loading", () => {
      const { container } = render(
        <LiteYouTubeEmbed {...defaultProps} lazyLoad webp />
      );

      // Should use webp format
      const thumbnail = container.querySelector(".lty-thumbnail");
      expect(thumbnail).toHaveAttribute(
        "src",
        expect.stringContaining(".webp")
      );
    });

    test("works with custom poster resolution and lazy loading", () => {
      const { container } = render(
        <LiteYouTubeEmbed
          {...defaultProps}
          lazyLoad
          poster="maxresdefault"
          as
          imgResolution
        />
      );

      // Should use maxresdefault resolution
      const thumbnail = container.querySelector(".lty-thumbnail");
      expect(thumbnail).toHaveAttribute(
        "src",
        expect.stringContaining("maxresdefault")
      );
    });
  });

  describe("SEO features", () => {
    test("renders JSON-LD structured data when seo prop is provided", () => {
      const seoProps = {
        ...defaultProps,
        seo: {
          name: "Rick Astley - Never Gonna Give You Up (Official Video)",
          description:
            "The official video for Rick Astley's 1987 hit Never Gonna Give You Up",
          uploadDate: "2009-10-25T00:00:00Z",
          duration: "PT3M33S",
        },
      };

      const { container } = render(<LiteYouTubeEmbed {...seoProps} />);

      // Check if JSON-LD script is rendered
      const jsonLdScript = container.querySelector(
        'script[type="application/ld+json"]'
      );
      expect(jsonLdScript).toBeInTheDocument();

      // Parse and verify JSON-LD content
      if (jsonLdScript && jsonLdScript.textContent) {
        const jsonLdData = JSON.parse(jsonLdScript.textContent);
        expect(jsonLdData["@context"]).toBe("https://schema.org");
        expect(jsonLdData["@type"]).toBe("VideoObject");
        expect(jsonLdData.name).toBe(seoProps.seo.name);
        expect(jsonLdData.description).toBe(seoProps.seo.description);
        expect(jsonLdData.uploadDate).toBe(seoProps.seo.uploadDate);
        expect(jsonLdData.duration).toBe(seoProps.seo.duration);
        expect(jsonLdData.contentUrl).toBe(
          `https://www.youtube.com/watch?v=${defaultProps.id}`
        );
        expect(jsonLdData.embedUrl).toBe(
          `https://www.youtube-nocookie.com/embed/${defaultProps.id}`
        );
        expect(Array.isArray(jsonLdData.thumbnailUrl)).toBe(true);
        expect(jsonLdData.thumbnailUrl.length).toBeGreaterThan(0);
      }
    });

    test("falls back to title prop when seo.name is not provided", () => {
      const seoProps = {
        ...defaultProps,
        seo: {
          description: "A great video",
          duration: "PT3M33S",
        },
      };

      const { container } = render(<LiteYouTubeEmbed {...seoProps} />);

      const jsonLdScript = container.querySelector(
        'script[type="application/ld+json"]'
      );
      if (jsonLdScript && jsonLdScript.textContent) {
        const jsonLdData = JSON.parse(jsonLdScript.textContent);
        expect(jsonLdData.name).toBe(defaultProps.title);
      }
    });

    test("uses custom thumbnailUrl when provided in seo prop", () => {
      const customThumbnailUrl = "https://example.com/custom-thumbnail.jpg";
      const seoProps = {
        ...defaultProps,
        seo: {
          thumbnailUrl: customThumbnailUrl,
          duration: "PT3M33S",
        },
      };

      const { container } = render(<LiteYouTubeEmbed {...seoProps} />);

      const jsonLdScript = container.querySelector(
        'script[type="application/ld+json"]'
      );
      if (jsonLdScript && jsonLdScript.textContent) {
        const jsonLdData = JSON.parse(jsonLdScript.textContent);
        expect(jsonLdData.thumbnailUrl).toContain(customThumbnailUrl);
      }
    });

    test("does not render JSON-LD for playlists", () => {
      const playlistProps = {
        ...defaultProps,
        playlist: true,
        seo: {
          name: "My Playlist",
          duration: "PT10M",
        },
      };

      const { container } = render(<LiteYouTubeEmbed {...playlistProps} />);

      // JSON-LD should not be rendered for playlists
      const jsonLdScript = container.querySelector(
        'script[type="application/ld+json"]'
      );
      expect(jsonLdScript).not.toBeInTheDocument();
    });

    test("renders noscript fallback by default", () => {
      const { container } = render(<LiteYouTubeEmbed {...defaultProps} />);

      // Check if noscript element is rendered
      const noscript = container.querySelector("noscript");
      expect(noscript).toBeInTheDocument();

      // Check if noscript contains the expected content
      if (noscript && noscript.innerHTML) {
        expect(noscript.innerHTML).toContain(
          `https://www.youtube.com/watch?v=${defaultProps.id}`
        );
        expect(noscript.innerHTML).toContain(defaultProps.title);
        expect(noscript.innerHTML).toContain("on YouTube");
        expect(noscript.innerHTML).toContain(
          `Watch ${defaultProps.title} on YouTube`
        );
      }
    });

    test("does not render noscript when noscriptFallback is false", () => {
      const { container } = render(
        <LiteYouTubeEmbed {...defaultProps} noscriptFallback={false} />
      );

      // Noscript should not be rendered
      const noscript = container.querySelector("noscript");
      expect(noscript).not.toBeInTheDocument();
    });

    test("does not render noscript fallback for playlists", () => {
      const playlistProps = {
        ...defaultProps,
        playlist: true,
      };

      const { container } = render(<LiteYouTubeEmbed {...playlistProps} />);

      // Noscript should not be rendered for playlists
      const noscript = container.querySelector("noscript");
      expect(noscript).not.toBeInTheDocument();
    });

    test("uses youtube.com in JSON-LD embedUrl when cookie prop is true", () => {
      const seoProps = {
        ...defaultProps,
        cookie: true,
        seo: {
          duration: "PT3M33S",
        },
      };

      const { container } = render(<LiteYouTubeEmbed {...seoProps} />);

      const jsonLdScript = container.querySelector(
        'script[type="application/ld+json"]'
      );
      if (jsonLdScript && jsonLdScript.textContent) {
        const jsonLdData = JSON.parse(jsonLdScript.textContent);
        expect(jsonLdData.embedUrl).toBe(
          `https://www.youtube.com/embed/${defaultProps.id}`
        );
      }
    });

    test("renders both JSON-LD and noscript when seo prop is provided", () => {
      const seoProps = {
        ...defaultProps,
        seo: {
          name: "Test Video",
          description: "A test video",
          duration: "PT3M33S",
        },
      };

      const { container } = render(<LiteYouTubeEmbed {...seoProps} />);

      // Both should be present
      const jsonLdScript = container.querySelector(
        'script[type="application/ld+json"]'
      );
      const noscript = container.querySelector("noscript");

      expect(jsonLdScript).toBeInTheDocument();
      expect(noscript).toBeInTheDocument();
    });
  });

  describe("Player Events", () => {
    // Helper function to simulate postMessage events from YouTube
    const simulateYouTubeEvent = (
      eventName: string,
      info?: Record<string, unknown> | number,
      origin = "https://www.youtube.com"
    ) => {
      const event = new MessageEvent("message", {
        data: JSON.stringify({ event: eventName, info }),
        origin,
      });
      window.dispatchEvent(event);
    };

    test("calls onReady when player is ready", async () => {
      const onReady = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onReady={onReady} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate YouTube onReady event
      await waitFor(() => {
        simulateYouTubeEvent("onReady");
      });

      expect(onReady).toHaveBeenCalledWith({
        videoId: defaultProps.id,
        title: defaultProps.title,
      });
    });

    test("calls onStateChange when player state changes", async () => {
      const onStateChange = vi.fn();
      render(
        <LiteYouTubeEmbed
          {...defaultProps}
          enableJsApi
          onStateChange={onStateChange}
        />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate state change to PLAYING
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PLAYING,
          currentTime: 10.5,
          duration: 213,
        });
      });

      expect(onStateChange).toHaveBeenCalledWith({
        state: PlayerState.PLAYING,
        currentTime: 10.5,
        duration: 213,
      });
    });

    test("calls onPlay when video starts playing", async () => {
      const onPlay = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onPlay={onPlay} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate state change to PLAYING
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PLAYING,
        });
      });

      expect(onPlay).toHaveBeenCalled();
    });

    test("calls onPause when video is paused", async () => {
      const onPause = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onPause={onPause} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate state change to PAUSED
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PAUSED,
        });
      });

      expect(onPause).toHaveBeenCalled();
    });

    test("calls onEnd when video ends", async () => {
      const onEnd = vi.fn();
      render(<LiteYouTubeEmbed {...defaultProps} enableJsApi onEnd={onEnd} />);

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate state change to ENDED
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.ENDED,
        });
      });

      expect(onEnd).toHaveBeenCalled();
    });

    test("calls onBuffering when video is buffering", async () => {
      const onBuffering = vi.fn();
      render(
        <LiteYouTubeEmbed
          {...defaultProps}
          enableJsApi
          onBuffering={onBuffering}
        />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate state change to BUFFERING
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.BUFFERING,
        });
      });

      expect(onBuffering).toHaveBeenCalled();
    });

    test("calls onError when player encounters an error", async () => {
      const onError = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onError={onError} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // YouTube sends the error code as a bare number in `info`
      // e.g. {"event":"onError","info":150} — see issue #287
      await waitFor(() => {
        simulateYouTubeEvent("onError", PlayerError.NOT_EMBEDDABLE_DISGUISED);
      });

      expect(onError).toHaveBeenCalledWith(
        PlayerError.NOT_EMBEDDABLE_DISGUISED
      );
    });

    test("calls onError when error code is nested in an object", async () => {
      const onError = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onError={onError} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Fallback shape: {"event":"onError","info":{"errorCode":100}}
      await waitFor(() => {
        simulateYouTubeEvent("onError", {
          errorCode: PlayerError.VIDEO_NOT_FOUND,
        });
      });

      expect(onError).toHaveBeenCalledWith(PlayerError.VIDEO_NOT_FOUND);
    });

    test("does not throw when onError info is a number and no handler catches it", async () => {
      // Regression test for issue #287: "Cannot use 'in' operator to
      // search for 'errorCode' in 150"
      const onReady = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onReady={onReady} />
      );

      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      await waitFor(() => {
        expect(() =>
          simulateYouTubeEvent("onError", PlayerError.NOT_EMBEDDABLE_DISGUISED)
        ).not.toThrow();
      });
    });

    test("calls onPlaybackRateChange when playback speed changes", async () => {
      const onPlaybackRateChange = vi.fn();
      render(
        <LiteYouTubeEmbed
          {...defaultProps}
          enableJsApi
          onPlaybackRateChange={onPlaybackRateChange}
        />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate playback rate change
      await waitFor(() => {
        simulateYouTubeEvent("onPlaybackRateChange", {
          playbackRate: 1.5,
        });
      });

      expect(onPlaybackRateChange).toHaveBeenCalledWith(1.5);
    });

    test("calls onPlaybackQualityChange when video quality changes", async () => {
      const onPlaybackQualityChange = vi.fn();
      render(
        <LiteYouTubeEmbed
          {...defaultProps}
          enableJsApi
          onPlaybackQualityChange={onPlaybackQualityChange}
        />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate quality change
      await waitFor(() => {
        simulateYouTubeEvent("onPlaybackQualityChange", {
          playbackQuality: "hd1080",
        });
      });

      expect(onPlaybackQualityChange).toHaveBeenCalledWith("hd1080");
    });

    test("does not call event handlers when enableJsApi is false", async () => {
      const onPlay = vi.fn();
      render(<LiteYouTubeEmbed {...defaultProps} onPlay={onPlay} />);

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate state change
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PLAYING,
        });
      });

      // Handler should not be called without enableJsApi
      expect(onPlay).not.toHaveBeenCalled();
    });

    test("does not call event handlers before iframe is loaded", async () => {
      const onReady = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onReady={onReady} />
      );

      // Don't click to load iframe - it's not loaded yet
      // Simulate event anyway
      await waitFor(() => {
        simulateYouTubeEvent("onReady");
      });

      // Handler should not be called before iframe is loaded
      expect(onReady).not.toHaveBeenCalled();
    });

    test("ignores events from non-YouTube origins", async () => {
      const onReady = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onReady={onReady} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate event from wrong origin
      await waitFor(() => {
        simulateYouTubeEvent("onReady", undefined, "https://evil.com");
      });

      // Handler should not be called for non-YouTube origins
      expect(onReady).not.toHaveBeenCalled();
    });

    test("accepts events from youtube-nocookie.com origin", async () => {
      const onReady = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onReady={onReady} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate event from youtube-nocookie origin
      await waitFor(() => {
        simulateYouTubeEvent(
          "onReady",
          undefined,
          "https://www.youtube-nocookie.com"
        );
      });

      // Handler should be called for youtube-nocookie.com
      expect(onReady).toHaveBeenCalled();
    });

    test("calls both onStateChange and convenience handlers", async () => {
      const onStateChange = vi.fn();
      const onPlay = vi.fn();
      render(
        <LiteYouTubeEmbed
          {...defaultProps}
          enableJsApi
          onStateChange={onStateChange}
          onPlay={onPlay}
        />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate state change to PLAYING
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PLAYING,
        });
      });

      // Both handlers should be called
      expect(onStateChange).toHaveBeenCalled();
      expect(onPlay).toHaveBeenCalled();
    });

    test("handles multiple state changes correctly", async () => {
      const onPlay = vi.fn();
      const onPause = vi.fn();
      const onEnd = vi.fn();
      render(
        <LiteYouTubeEmbed
          {...defaultProps}
          enableJsApi
          onPlay={onPlay}
          onPause={onPause}
          onEnd={onEnd}
        />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate multiple state changes
      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PLAYING,
        });
      });
      expect(onPlay).toHaveBeenCalledTimes(1);

      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PAUSED,
        });
      });
      expect(onPause).toHaveBeenCalledTimes(1);

      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.PLAYING,
        });
      });
      expect(onPlay).toHaveBeenCalledTimes(2);

      await waitFor(() => {
        simulateYouTubeEvent("onStateChange", {
          playerState: PlayerState.ENDED,
        });
      });
      expect(onEnd).toHaveBeenCalledTimes(1);
    });

    test("onReady is only called once even if event is received multiple times", async () => {
      const onReady = vi.fn();
      render(
        <LiteYouTubeEmbed {...defaultProps} enableJsApi onReady={onReady} />
      );

      // Click to load iframe
      const playButton = screen.getByRole("button");
      fireEvent.click(playButton);

      // Simulate onReady event multiple times
      await waitFor(() => {
        simulateYouTubeEvent("onReady");
        simulateYouTubeEvent("onReady");
        simulateYouTubeEvent("onReady");
      });

      // Handler should only be called once
      expect(onReady).toHaveBeenCalledTimes(1);
    });
  });
});
