'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  X,
  Loader2,
  Sparkles,
  TrendingUp,
  Tag,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import SafeImage from '@/components/common/SafeImage';
import { api } from '@/services/api';
import { formatPrice } from '@/config/brandConfig';

const POPULAR_SEARCH_FALLBACKS = [
  'Gold Necklace',
  'Diamond Rings',
  'Bridal Jewellery',
  'Antique Bangles',
  'Solitaire Rings',
  '22K Gold Chains',
  'Jhumkas & Earrings',
  "Men's Kada & Rings",
];

const CURATED_CATEGORY_MAPPING = {
  bridal: '/wedding',
  wedding: '/wedding',
  gold: '/gold',
  diamond: '/diamond',
  necklaces: '/necklaces',
  earrings: '/earrings',
  rings: '/rings',
  bangles: '/bangles',
  'daily-wear': '/daily-wear',
  men: '/men',
  kids: '/kids',
  gifting: '/gifting',
};

export default function SearchDropdown({
  isMobile = false,
  onClose,
  autoFocus = false,
  className = '',
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [searchData, setSearchData] = useState({
    popularSearches: POPULAR_SEARCH_FALLBACKS,
    categories: [],
    suggestions: [],
    products: [],
    totalMatches: 0,
  });

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Fetch suggestions with debounce and cancellation
  const fetchSuggestions = useCallback((searchStr) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);

    api
      .getSearchSuggestions(searchStr, { signal: controller.signal })
      .then((res) => {
        if (res && res.success) {
          setSearchData({
            popularSearches: res.popularSearches || POPULAR_SEARCH_FALLBACKS,
            categories: res.categories || [],
            suggestions: res.suggestions || [],
            products: res.products || [],
            totalMatches: res.totalMatches || 0,
          });
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('[Search] Failed to fetch suggestions:', err.message);
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Handle query change with 250ms debounce
  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setSelectedIndex(-1);
    setIsOpen(true);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 250);
  };

  // Initial load of trending/popular searches when dropdown opens
  const handleInputFocus = () => {
    setIsOpen(true);
    if (!query.trim() && searchData.categories.length === 0 && searchData.products.length === 0) {
      fetchSuggestions('');
    }
  };

  // Close when clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Clean up timers and abort controller
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  // Navigate to query search page
  const executeSearch = useCallback(
    (targetQuery) => {
      const q = (targetQuery || query).trim();
      if (!q) return;
      setIsOpen(false);
      setSelectedIndex(-1);
      if (onClose) onClose();
      router.push(`/products?search=${encodeURIComponent(q)}`);
    },
    [query, router, onClose]
  );

  // Navigate to category page
  const navigateCategory = useCallback(
    (category) => {
      setIsOpen(false);
      setSelectedIndex(-1);
      if (onClose) onClose();
      const slug = (category.slug || '').toLowerCase();
      if (CURATED_CATEGORY_MAPPING[slug]) {
        router.push(CURATED_CATEGORY_MAPPING[slug]);
      } else {
        router.push(`/products?category=${encodeURIComponent(category.name || category.slug)}`);
      }
    },
    [router, onClose]
  );

  // Navigate to product page
  const navigateProduct = useCallback(
    (product) => {
      setIsOpen(false);
      setSelectedIndex(-1);
      if (onClose) onClose();
      router.push(`/products/${product.slug || product._id}`);
    },
    [router, onClose]
  );

  // Clear query
  const handleClear = () => {
    setQuery('');
    setSelectedIndex(-1);
    fetchSuggestions('');
    if (inputRef.current) inputRef.current.focus();
  };

  // Build flattened list of navigable items for keyboard navigation
  const navigableItems = useMemo(() => {
    const items = [];
    // 1. Suggestions
    searchData.suggestions.forEach((s) => {
      items.push({ type: 'suggestion', value: s });
    });
    // 2. Categories
    searchData.categories.forEach((cat) => {
      items.push({ type: 'category', value: cat });
    });
    // 3. Products
    searchData.products.forEach((prod) => {
      items.push({ type: 'product', value: prod });
    });
    // 4. "View all results" CTA
    if (query.trim()) {
      items.push({ type: 'viewAll', value: query.trim() });
    }
    return items;
  }, [searchData, query]);

  // Keyboard navigation handler
  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSelectedIndex(-1);
      inputRef.current?.blur();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (navigableItems.length === 0) return;
      setSelectedIndex((prev) => (prev + 1) % navigableItems.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (navigableItems.length === 0) return;
      setSelectedIndex((prev) => (prev - 1 + navigableItems.length) % navigableItems.length);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < navigableItems.length) {
        const item = navigableItems[selectedIndex];
        if (item.type === 'suggestion') executeSearch(item.value);
        else if (item.type === 'category') navigateCategory(item.value);
        else if (item.type === 'product') navigateProduct(item.value);
        else if (item.type === 'viewAll') executeSearch(item.value);
      } else {
        executeSearch(query);
      }
    }
  };

  const hasResults =
    searchData.suggestions.length > 0 ||
    searchData.categories.length > 0 ||
    searchData.products.length > 0;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* ── SEARCH INPUT FORM ── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          executeSearch(query);
        }}
        className="relative w-full flex items-center"
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocus}
          placeholder="Search jewellery, collections, designs..."
          aria-label="Search jewellery, collections, designs"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          role="combobox"
          className="w-full pl-10 pr-16 sm:pr-20 py-2.5 sm:py-2.5 text-sm sm:text-sm bg-[#F8F5EF] border border-[#E6DFD3] rounded-full focus:outline-none focus:border-[#C2AA6A] focus:bg-white focus:ring-2 focus:ring-[#C2AA6A]/20 text-[#4A0B13] placeholder:text-[#8C827A] font-sans transition-all shadow-2xs"
        />

        {/* Left Search Icon */}
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#C2AA6A] flex items-center">
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#C2AA6A]" />
          ) : (
            <Search className="w-4 h-4 text-[#C2AA6A]" />
          )}
        </div>

        {/* Right Action Buttons */}
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-full text-[#8C827A] hover:text-[#4A0B13] hover:bg-[#EAE4D7] transition-colors"
              aria-label="Clear search input"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="submit"
            className="p-1 sm:px-2.5 sm:py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-[#4A0B13] hover:text-[#C2AA6A] hover:bg-[#F0EBE1] transition-all flex items-center gap-1"
            aria-label="Submit search"
          >
            <span className="hidden sm:inline">Search</span>
            <ChevronRight className="w-3.5 h-3.5 sm:hidden" />
          </button>
        </div>
      </form>

      {/* ── DROPDOWN SUGGESTIONS PANEL ── */}
      {isOpen && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 mt-2 bg-white border border-[#C2AA6A]/35 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200 ${
            isMobile
              ? 'max-h-[75vh] overflow-y-auto'
              : 'max-h-[580px] overflow-y-auto md:w-[600px] lg:w-[680px] -left-8 md:left-0'
          }`}
        >
          {/* Subtle gold gradient accent bar at top */}
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#C2AA6A] to-transparent" />

          <div className="p-4 sm:p-5 space-y-4">
            {/* 1. POPULAR SEARCHES (when empty or prominent) */}
            {!query.trim() && (
              <div>
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C2AA6A]" />
                  <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[#8B1E2D]">
                    Popular Searches
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {searchData.popularSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans bg-[#F8F5EF] hover:bg-[#4A0B13] text-[#4A0B13] hover:text-[#F8F5EF] border border-[#E6DFD3] hover:border-[#4A0B13] transition-all shadow-2xs group cursor-pointer"
                    >
                      <TrendingUp className="w-3 h-3 text-[#C2AA6A] group-hover:text-[#F8F5EF] transition-colors" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 2. DYNAMIC SUGGESTIONS (when typing) */}
            {query.trim() && searchData.suggestions.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Search className="w-3.5 h-3.5 text-[#C2AA6A]" />
                  <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[#8B1E2D]">
                    Search Suggestions
                  </span>
                </div>
                <div className="space-y-1">
                  {searchData.suggestions.map((s, idx) => {
                    const isSelected = selectedIndex === idx;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => executeSearch(s)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-sans text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#F4EFE6] text-[#4A0B13] font-semibold'
                            : 'hover:bg-[#F8F5EF] text-[#292923]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Search className="w-3 h-3 text-[#C2AA6A] shrink-0" />
                          <span>{s}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#C2AA6A] opacity-60" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. MATCHING CATEGORIES & COLLECTIONS */}
            {searchData.categories.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Tag className="w-3.5 h-3.5 text-[#C2AA6A]" />
                  <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[#8B1E2D]">
                    Collections & Categories
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {searchData.categories.map((cat, idx) => {
                    const navIndex = searchData.suggestions.length + idx;
                    const isSelected = selectedIndex === navIndex;
                    return (
                      <button
                        key={cat.slug || cat.name}
                        type="button"
                        onClick={() => navigateCategory(cat)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#C2AA6A] bg-[#FBF9F4] shadow-xs'
                            : 'border-[#E6DFD3] hover:border-[#C2AA6A]/60 hover:bg-[#F8F5EF]'
                        }`}
                      >
                        <div className="min-w-0 pr-1">
                          <p className="font-serif text-xs font-medium text-[#4A0B13] truncate">
                            {cat.name}
                          </p>
                          {cat.count != null && (
                            <p className="text-[10px] font-sans text-[#8C827A]">
                              {cat.count} {cat.count === 1 ? 'creation' : 'creations'}
                            </p>
                          )}
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-[#C2AA6A] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. MATCHING PRODUCTS PREVIEW */}
            {searchData.products.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-[#8B1E2D]">
                    {query.trim() ? 'Matching Creations' : 'Trending Bestsellers'}
                  </span>
                  {query.trim() && searchData.totalMatches > 0 && (
                    <span className="text-[11px] font-sans text-[#8C827A]">
                      Showing top {Math.min(searchData.products.length, 6)} of {searchData.totalMatches}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {searchData.products.slice(0, 6).map((product, idx) => {
                    const navIndex =
                      searchData.suggestions.length + searchData.categories.length + idx;
                    const isSelected = selectedIndex === navIndex;
                    const image =
                      (Array.isArray(product.images) && product.images[0]) ||
                      product.image ||
                      '/images/placeholder-jewelry.jpg';

                    return (
                      <div
                        key={product._id || product.slug}
                        onClick={() => navigateProduct(product)}
                        className={`group flex items-center gap-3 p-2 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#C2AA6A] bg-[#FBF9F4] shadow-xs'
                            : 'border-[#E6DFD3] hover:border-[#C2AA6A]/60 hover:bg-[#F8F5EF]'
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-[#F2EEE5] shrink-0 border border-[#E6DFD3]">
                          <SafeImage
                            src={image}
                            alt={product.name}
                            fill
                            sizes="56px"
                            className="object-contain p-0.5 group-hover:scale-105 transition-transform duration-300"
                            fallbackSrc="/images/placeholder-jewelry.jpg"
                          />
                        </div>

                        {/* Details */}
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-xs text-[#17382D] truncate font-medium group-hover:text-[#8B1E2D] transition-colors">
                            {product.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-sans text-[#8C827A] truncate">
                              {product.subcategory || product.category || product.metalType || 'Fine Jewellery'}
                            </span>
                            {product.purity && (
                              <span className="text-[9px] font-sans px-1.5 py-0.2 bg-[#F0EBE1] text-[#4A0B13] rounded-xs">
                                {product.purity}
                              </span>
                            )}
                          </div>
                          <p className="font-sans text-xs font-semibold text-[#4A0B13] mt-1">
                            {product.price != null ? formatPrice(product.price) : 'Price on request'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. NO RESULTS STATE */}
            {query.trim() && !isLoading && !hasResults && (
              <div className="py-6 px-4 text-center">
                <div className="w-12 h-12 rounded-full bg-[#F8F5EF] border border-[#E6DFD3] flex items-center justify-center mx-auto mb-3 text-[#C2AA6A]">
                  <Search className="w-6 h-6" />
                </div>
                <h4 className="font-serif text-sm font-semibold text-[#4A0B13]">
                  No exact creations found for &ldquo;{query}&rdquo;
                </h4>
                <p className="text-xs font-sans text-[#8C827A] mt-1 max-w-sm mx-auto">
                  Try checking the spelling or explore popular categories like Gold Necklaces, Diamond Rings, or Bridal Sets.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {POPULAR_SEARCH_FALLBACKS.slice(0, 4).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => executeSearch(term)}
                      className="px-2.5 py-1 text-xs font-sans rounded-full bg-[#F8F5EF] text-[#4A0B13] border border-[#E6DFD3] hover:border-[#C2AA6A] transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 6. BOTTOM ACTION BAR / VIEW ALL RESULTS */}
          {query.trim() && (
            <div className="px-4 py-3 bg-[#F8F5EF] border-t border-[#E6DFD3] flex items-center justify-between">
              <span className="text-xs font-sans text-[#716D64]">
                Press <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-[#D5CBB8] rounded shadow-2xs font-mono">↵ Enter</kbd> to search
              </span>
              <button
                type="button"
                onClick={() => executeSearch(query)}
                className="inline-flex items-center gap-1.5 text-xs font-sans font-semibold text-[#8B1E2D] hover:text-[#4A0B13] group"
              >
                <span>
                  {searchData.totalMatches > 0
                    ? `View all ${searchData.totalMatches} results`
                    : `Search for "${query}"`}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#C2AA6A] group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
